import { adjustLoad } from './loadAdjust';
import { readiness } from './readiness';
import { tplA } from './__fixtures__/workout';

const r = (debtMin: number) => readiness({ debtMin, avg7dMin: 0, goalMin: 480, recoveryMinIfBedAt: 0 });

test('normal e descanso não mudam a ficha', () => {
  expect(adjustLoad(tplA, r(0))).toEqual({ template: tplA, changes: [] });
  expect(adjustLoad(tplA, r(200)).changes).toEqual([]);
});

test('15%: tira 1 série só dos compostos, mínimo 1', () => {
  const snapshot = JSON.stringify(tplA);
  const res = adjustLoad(tplA, r(40));
  expect(res.changes).toEqual([{ exerciseId: 'supino', name: 'Supino reto', field: 'sets', before: 3, after: 2 }]);
  expect(res.template.exercises[0].sets).toHaveLength(2);
  expect(res.template.exercises[1].sets).toHaveLength(3);
  expect(res.template.exercises[2].sets).toHaveLength(1);
  expect(res.template.estMin).toBe(Math.round((60 * 6) / 7));
  expect(JSON.stringify(tplA)).toBe(snapshot); // imutável
});

test('30%: 1 série de todos e −10% nos compostos a 0,5 kg', () => {
  const res = adjustLoad(tplA, r(100));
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
  expect(adjustLoad(empty, r(100)).template.estMin).toBe(60);
});
