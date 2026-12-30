import { prepareLogout, syncNow } from '../integration/sync';
import { api, ApiError } from '../integration/api';
import { ackOps, applyRemote, countPending, pendingOps, setMeta } from '../state/db';
import { getState } from '../state/store';

jest.mock('../integration/api', () => ({ api: jest.fn(), apiConfigured: () => true, ApiError: jest.requireActual('../integration/api').ApiError }));
jest.mock('../state/store', () => ({ getState: jest.fn() }));
jest.mock('../state/db', () => ({
  pendingOps: jest.fn(), ackOps: jest.fn(), applyRemote: jest.fn(),
  countPending: jest.fn(), getMeta: async () => null, setMeta: jest.fn(),
}));

const state = { auth: { userId: 'A' }, setSync: jest.fn(), hydrateRemote: jest.fn() };
const deletion = { op_id: '1', collection: 'blocks', id: 'day', data: null, updated_at: 1, deleted: true };
beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(getState).mockReturnValue(state as unknown as ReturnType<typeof getState>);
  jest.mocked(pendingOps).mockResolvedValue([]);
  jest.mocked(countPending).mockResolvedValue(0);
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

test.each([[0, 'clear'], [1, 'confirm']] as const)('saída após expiração com %i pendências', async (pending, action) => {
  const session = getState().auth;
  const setAuth = jest.fn(() => jest.mocked(getState).mockReturnValue({ ...getState(), auth: null }));
  jest.mocked(getState).mockReturnValue({ ...getState(), setAuth, showToast: jest.fn() });
  jest.mocked(countPending).mockResolvedValue(pending);
  jest.mocked(api).mockRejectedValueOnce(new ApiError(401, 'expired', 'Sessão expirada'));
  expect(await prepareLogout(session)).toBe(action);
  expect(setAuth).toHaveBeenCalledWith(null);
});

test('a saída não apaga dados de uma conta que entrou durante o envio', async () => {
  const session = getState().auth!;
  jest.mocked(api).mockImplementationOnce(async () => {
    jest.mocked(getState).mockReturnValue({ ...getState(), auth: { ...session, userId: 'B' } });
    return { docs: [], now: 2 };
  });
  expect(await prepareLogout(session)).toBe('cancel');
});

test('um registro recusado não segura os outros nem o que vem da conta', async () => {
  const ops = ['a', 'ruim', 'b', 'c'].map((op_id) => ({ ...deletion, op_id }));
  const left = new Set(ops);
  jest.mocked(pendingOps).mockImplementation(async () => [...left]);
  jest.mocked(ackOps).mockImplementation(async (ids) => { for (const o of ops) if (ids.includes(o.op_id)) left.delete(o); });
  jest.mocked(countPending).mockResolvedValue(1);
  jest.mocked(api).mockImplementation(async (path, options) => {
    if (path !== '/sync/push') return { docs: [], now: 2 };
    const sent = (options!.body as { ops: typeof ops }).ops.map((o) => o.op_id);
    if (sent.includes('ruim')) throw new ApiError(400, 'op_invalida', 'id inválido');
    return { applied: sent };
  });
  expect(await syncNow()).toMatchObject({ ok: true, message: expect.stringContaining('não aceitou') });
  expect([...left].map((o) => o.op_id)).toEqual(['ruim']);
  expect(setMeta).toHaveBeenCalledWith('last_pull', '2');
  // Da segunda vez o recusado nem é enviado.
  jest.mocked(api).mockClear();
  await syncNow();
  expect(jest.mocked(api).mock.calls.map(([path]) => path)).toEqual(['/sync/pull?since=0']);
});

test('trocar de conta no meio da divisão não envia o resto com a outra sessão', async () => {
  jest.mocked(pendingOps).mockResolvedValue(['x', 'y'].map((op_id) => ({ ...deletion, op_id })));
  jest.mocked(api).mockImplementationOnce(async () => {
    jest.mocked(getState).mockReturnValue({ ...getState(), auth: null });
    throw new ApiError(400, 'op_invalida', 'id inválido');
  });
  expect((await syncNow()).ok).toBe(false);
  expect(api).toHaveBeenCalledTimes(1);
  expect(ackOps).not.toHaveBeenCalled();
});
