import { afterSet, pairGroups } from './superset';

it('agrupa em cadeia e ignora o último marcado', () => {
  expect(pairGroups([{ id: 'a', pair: true }, { id: 'b', pair: true }, { id: 'c' }, { id: 'd', pair: true }])).toEqual({ a: 'a', b: 'a', c: 'a' });
});
it('alterna sem descanso e descansa ao fechar a volta', () => {
  const s = (exerciseId: string, setIndex: number, done = false) => ({ exerciseId, name: exerciseId, weightKg: 0, reps: 10, setIndex, done, pair: 'a' });
  const sets = [s('a', 0), s('a', 1), s('b', 0), s('b', 1)];
  expect(afterSet(sets, sets[0])).toEqual({ current: 'b', rest: false });
  sets[0].done = true;
  expect(afterSet(sets, sets[2])).toEqual({ current: 'a', rest: true });
  sets[2].done = true; sets[1].done = true;
  expect(afterSet(sets, sets[3])).toEqual({ current: 'b', rest: true });
  expect(afterSet(sets, { ...sets[1], pair: undefined })).toEqual({ current: 'a', rest: true });
});
