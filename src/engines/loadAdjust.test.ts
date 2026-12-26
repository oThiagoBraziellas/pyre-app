import { adjustLoad, shorten } from './loadAdjust';
import { tplA } from './__fixtures__/workout';


test('15%: tira 1 série só dos compostos, mínimo 1', () => {
  const snapshot = JSON.stringify(tplA);
  const res = adjustLoad(tplA, 15);
  expect(res.changes).toEqual([{ exerciseId: 'supino', name: 'Supino reto', field: 'sets', before: 3, after: 2 }]);
  expect(res.template.exercises[0].sets).toHaveLength(2);
  expect(res.template.exercises[1].sets).toHaveLength(3);
  expect(res.template.exercises[2].sets).toHaveLength(1);
  expect(res.template.estMin).toBe(Math.round((60 * 6) / 7));
  expect(JSON.stringify(tplA)).toBe(snapshot); // imutável
});

test('30%: 1 série de todos e −10% nos compostos a 0,5 kg', () => {
  const res = adjustLoad(tplA, 30);
  expect(res.changes).toEqual([
    { exerciseId: 'supino', name: 'Supino reto', field: 'sets', before: 3, after: 2 },
    { exerciseId: 'supino', name: 'Supino reto', field: 'weightKg', before: 62.5, after: 56.5 },
    { exerciseId: 'crucifixo', name: 'Crucifixo', field: 'sets', before: 3, after: 2 },
  ]);
  expect(res.template.exercises[0].sets.map((s) => s.weightKg)).toEqual([54, 56.5]);
  expect(res.template.exercises[1].sets[0].weightKg).toBe(14);
  expect(res.template.exercises[2].sets[0].weightKg).toBeNull();
  expect(res.template.estMin).toBe(Math.round((60 * 5) / 7));
});

test('ficha vazia', () => {
  const empty = { ...tplA, exercises: [] };
  expect(adjustLoad(empty, 30).template.estMin).toBe(60);
});

test('curta: cabe no tempo, mantém o composto e não mexe na ficha', () => {
  const est = (e: { sets: unknown[] }[]) => e.reduce((n, x) => n + x.sets.length * 5, 0);
  const snapshot = JSON.stringify(tplA);
  const cut = shorten(tplA, 20, est);
  expect(est(cut.exercises)).toBeLessThanOrEqual(20);
  expect(cut.exercises[0].id).toBe('supino');
  expect(shorten(tplA, 10, est).exercises.map((e) => [e.id, e.sets.length])).toEqual([['supino', 2]]);
  expect(JSON.stringify(tplA)).toBe(snapshot);
});
