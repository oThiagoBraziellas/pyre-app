import { applyWatchEvent, parseWatchEvent, toggleSet, watchState, type WatchEvent, type WatchSession } from './watch';

const set = (exerciseId: string, setIndex: number, extra = {}) => ({ exerciseId, name: exerciseId.toUpperCase(), setIndex, weightKg: 40, reps: 10, restSec: 60, done: false, ...extra });
const session = (sets = [set('a', 0), set('a', 1), set('b', 0)], extra: Partial<WatchSession> = {}): WatchSession =>
  ({ id: 's1', title: 'Peito', startedAt: 1, endedAt: null, sets, ...extra });
const unit = () => undefined;
const serie = (exerciseId: string, setIndex: number, at = 1000): WatchEvent => ({ id: `${exerciseId}${setIndex}`, tipo: 'serie', sessionId: 's1', exerciseId, setIndex, at });
const steps = (s: WatchSession) => watchState(s, null, [], 0, unit).sessao!.fila.map((f) => `${f.exerciseId}${f.setIndex}:${f.descanso}`);

it('marca, desmarca e descansa pela regra do player', () => {
  const s = session();
  const done = toggleSet(s.sets, s.sets[0], 'a', 1000);
  expect(done).toMatchObject({ current: 'a', rest: { total: 60, deadline: 61000 } });
  expect(done.sets.map((r) => r.done)).toEqual([true, false, false]);
  expect(toggleSet(done.sets, done.sets[0], 'b', 2000)).toEqual({ current: 'b', seenAt: 2000, sets: s.sets, rest: undefined });
  const noRest = [set('a', 0, { restSec: 0 })];
  expect(toggleSet(noRest, noRest[0], 'a', 0).rest).toBeUndefined();
});

it('monta a fila a partir do exercício atual e dá a volta no que ficou para trás', () => {
  expect(steps(session())).toEqual(['a0:60', 'a1:60', 'b0:60']);
  expect(steps(session(undefined, { current: 'b' }))).toEqual(['b0:60', 'a0:60', 'a1:60']);
});

it('na fila, séries combinadas alternam e só descansam quando a volta fecha', () => {
  const p = { pair: 'a' };
  expect(steps(session([set('a', 0, p), set('a', 1, p), set('b', 0, p), set('b', 1, p), set('c', 0)])))
    .toEqual(['a0:0', 'b0:60', 'a1:0', 'b1:60', 'c0:60']);
});

it('publica progresso, descanso e só o que o relógio precisa', () => {
  const s = session([set('a', 0, { done: true }), set('a', 1, { weightKg: 0 })], { rest: { total: 60, deadline: 61000 } });
  expect(watchState(s, 'Treino A', ['x'], 1000, () => 's')).toEqual({
    feitos: ['x'], hoje: 'Treino A',
    sessao: {
      id: 's1', titulo: 'Peito', pausada: false, feitas: 1, total: 2, descanso: { total: 60, fim: 61000 },
      fila: [{ exerciseId: 'a', setIndex: 1, nome: 'A', serie: 2, series: 2, kg: 0, reps: 10, unidade: 's', descanso: 60 }],
    },
  });
  expect(watchState(s, null, [], 61000, unit).sessao!.descanso).toBeNull();
  expect(watchState({ ...s, rest: { ...s.rest!, pausedAt: 21000 } }, null, [], 90000, unit).sessao!.descanso).toEqual({ total: 60, fim: 61000, parado: 40 });
  expect(watchState(undefined, 'Treino B', [], 0, unit)).toEqual({ feitos: [], hoje: 'Treino B', sessao: null });
});

it('repetir o mesmo evento não muda nada', () => {
  const once = applyWatchEvent(session(), serie('a', 0), 2000);
  expect(once).toMatchObject({ current: 'a', rest: { total: 60, deadline: 61000 } });
  expect(applyWatchEvent(once, serie('a', 0, 5000), 6000)).toBe(once);
});

it('ignora sessão encerrada, outra sessão e série que não existe', () => {
  const s = session();
  expect(applyWatchEvent(s, { ...serie('a', 0), sessionId: 'outra' }, 0)).toBe(s);
  expect(applyWatchEvent(s, serie('z', 0), 0)).toBe(s);
  const ended = session(undefined, { endedAt: 5 });
  expect(applyWatchEvent(ended, serie('a', 0), 0)).toBe(ended);
});

it('relógio adiantado não estica o descanso', () => {
  expect(applyWatchEvent(session(), serie('a', 0, 90000), 2000).rest).toEqual({ total: 60, deadline: 62000 });
});

it('ajusta e pula o descanso, menos o que começou depois do toque', () => {
  const s = session(undefined, { rest: { total: 60, deadline: 100000 } });
  const base = { id: 'e', sessionId: 's1' };
  expect(applyWatchEvent(s, { ...base, tipo: 'descanso', segundos: 15, at: 50000 }, 80000).rest).toEqual({ total: 65, deadline: 115000 });
  expect(applyWatchEvent(s, { ...base, tipo: 'descanso', segundos: -15, at: 95000 }, 95000).rest).toEqual({ total: 60, deadline: 96000 });
  expect(applyWatchEvent(s, { ...base, tipo: 'pular', at: 50000 }, 80000).rest).toBeUndefined();
  expect(applyWatchEvent(s, { ...base, tipo: 'pular', at: 30000 }, 80000)).toBe(s);
  expect(applyWatchEvent(s, { ...base, tipo: 'pular', at: 100000 }, 100000)).toBe(s);
});

it('recusa o que não é evento', () => {
  const ok = serie('a', 0);
  expect(parseWatchEvent(JSON.stringify({ ...ok, extra: 1 }))).toEqual(ok);
  for (const bad of ['', '{', 'null', '[]', '1', JSON.stringify({ ...ok, id: '' }), JSON.stringify({ ...ok, at: 'x' }), JSON.stringify({ ...ok, at: 1.5 }),
    JSON.stringify({ ...ok, setIndex: '0' }), JSON.stringify({ ...ok, tipo: 'apagar' }), JSON.stringify({ ...ok, tipo: 'descanso', segundos: 9999 })]) {
    expect(parseWatchEvent(bad)).toBeNull();
  }
});
