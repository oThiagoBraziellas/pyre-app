/** @jest-environment node */
import { connectHealth, disconnectHealth, syncHealth, useHealth } from '../health';
import * as source from '../health/source';
import { applyRemote, writeDoc } from '../state/db';
import { getState, useStore } from '../state/store';

const mockMeta = new Map<string, string>();
jest.mock('react-native', () => ({ AppState: { addEventListener: jest.fn() } }));
jest.mock('../health/source', () => ({
  hub: 'Central', status: jest.fn(async () => 'ok'), connect: jest.fn(async () => true), missing: jest.fn(async () => ({ list: [], all: false })),
  read: jest.fn(), write: jest.fn(async () => {}), manage: jest.fn(),
}));
jest.mock('../state/db', () => ({
  applyRemote: jest.fn(async (docs: unknown[]) => docs), writeDoc: jest.fn(async () => {}), wipe: jest.fn(async () => { mockMeta.clear(); }),
  getMeta: jest.fn(async (k: string) => mockMeta.get(k) ?? null),
  setMeta: jest.fn(async (k: string, v: string | null) => { if (v === null) mockMeta.delete(k); else mockMeta.set(k, v); }),
  loadAll: jest.fn(async () => []), newId: () => 'x',
}));

const end = new Date(); end.setHours(7, 0, 0, 0);
const data = { sleep: [{ start: +end - 8 * 3600000, end: +end, source: 'a' }], weight: [{ at: +end, kg: 75 }], steps: [], restingBpm: 55 };
const ids = () => [...Object.keys(getState().data.sleep), ...Object.keys(getState().data.weight)];

beforeEach(async () => {
  await getState().reset();
  jest.clearAllMocks();
  useStore.setState({ onboarded: true });
  jest.mocked(source.read).mockResolvedValue(data);
});

test('importa sem entrar na fila de sincronização e apaga ao desconectar', async () => {
  expect(await connectHealth()).toBe(true);
  expect(ids()).toHaveLength(2);
  expect(ids().every((id) => id.startsWith('saude-'))).toBe(true);
  expect(await disconnectHealth(true)).toBe(true);
  expect(ids()).toEqual([]);
  expect(mockMeta.has('health')).toBe(false);
  expect(writeDoc).not.toHaveBeenCalled();
});

test('repetir não relê antes de 15 min nem envia o mesmo treino', async () => {
  await connectHealth();
  const now = Date.now();
  useStore.setState((s) => ({ data: { ...s.data, sessions: { t: { id: 't', templateId: 'a', date: '', startedAt: now, endedAt: now + 60000, sets: [], metrics: null, adjusted: false } } } }));
  await syncHealth();
  expect(source.read).toHaveBeenCalledTimes(1);
  await syncHealth(true); await syncHealth(true);
  expect(source.write).toHaveBeenCalledTimes(1);
});

test('sair da conta durante a leitura não deixa dado de saúde no aparelho', async () => {
  await connectHealth();
  jest.mocked(source.read).mockImplementation(async () => { await getState().reset(); return data; });
  await syncHealth(true);
  expect(ids()).toEqual([]);
  expect(mockMeta.has('health')).toBe(false);
});

test('sair da conta durante a gravação desfaz o que foi gravado', async () => {
  jest.mocked(applyRemote).mockImplementationOnce(async (docs) => { await getState().reset(); return docs; });
  await connectHealth();
  expect(ids()).toEqual([]);
  expect(jest.mocked(applyRemote).mock.calls.at(-1)![0].every((d) => d.deleted && d.data === null)).toBe(true);
  expect(mockMeta.has('health')).toBe(false);
});

test('falha de leitura vira estado e recusa não conecta', async () => {
  jest.mocked(source.read).mockRejectedValue(Error('x'));
  await connectHealth();
  expect(useHealth.getState()).toMatchObject({ busy: false, link: { error: expect.stringContaining('Central') } });
  await disconnectHealth(false);
  jest.mocked(source.connect).mockResolvedValueOnce(false);
  expect(await connectHealth()).toBe(false);
  expect(useHealth.getState()).toMatchObject({ denied: true, link: null });
});
