import { syncNow } from '../integration/sync';
import { api } from '../integration/api';
import { ackOps, applyRemote, pendingOps, setMeta } from '../state/db';
import { getState } from '../state/store';

jest.mock('../integration/api', () => ({ api: jest.fn(), apiConfigured: () => true, ApiError: class extends Error {} }));
jest.mock('../state/store', () => ({ getState: jest.fn() }));
jest.mock('../state/db', () => ({
  pendingOps: jest.fn(), ackOps: jest.fn(), applyRemote: jest.fn(),
  countPending: async () => 0, getMeta: async () => null, setMeta: jest.fn(),
}));

const state = { auth: { userId: 'A' }, setSync: jest.fn(), hydrateRemote: jest.fn() };
const deletion = { op_id: '1', collection: 'blocks', id: 'day', data: null, updated_at: 1, deleted: true };
beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(getState).mockReturnValue(state as unknown as ReturnType<typeof getState>);
  jest.mocked(pendingOps).mockResolvedValue([]);
});

test('uma troca de conta descarta a resposta sem avançar o cursor', async () => {
  jest.mocked(api).mockImplementationOnce(async () => {
    jest.mocked(getState).mockReturnValue({ ...getState(), auth: null });
    return { docs: [deletion], now: 2 };
  });
  expect((await syncNow()).ok).toBe(false);
  expect(applyRemote).not.toHaveBeenCalled();
  expect(setMeta).not.toHaveBeenCalled();
  expect(state.hydrateRemote).not.toHaveBeenCalled();
});

test('uma interrupção preserva a exclusão para reenvio com o mesmo identificador', async () => {
  jest.mocked(pendingOps).mockResolvedValueOnce([deletion]).mockResolvedValueOnce([deletion]);
  jest.mocked(api).mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce({ applied: ['1'] }).mockResolvedValueOnce({ docs: [], now: 2 });
  expect((await syncNow()).ok).toBe(false);
  expect(ackOps).not.toHaveBeenCalled();
  expect((await syncNow()).ok).toBe(true);
  expect(api).toHaveBeenNthCalledWith(2, '/sync/push', { body: { ops: [{ ...deletion, data: {} }] } });
  expect(ackOps).toHaveBeenCalledWith(['1']);
});

test('a interface mantém a versão local quando SQLite recusa uma atualização antiga', async () => {
  jest.mocked(api).mockResolvedValue({ docs: [deletion], now: 2 });
  jest.mocked(applyRemote).mockResolvedValue([]);
  expect((await syncNow()).ok).toBe(true);
  expect(state.hydrateRemote).not.toHaveBeenCalled();
  expect(setMeta).toHaveBeenCalledWith('last_pull', '2');
});
