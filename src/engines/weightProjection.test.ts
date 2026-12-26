import { projectWeight, weeksToTarget } from './weightProjection';

test('perda no ritmo padrão 0,5 kg/sem', () => {
  expect(weeksToTarget(80, 78)).toBe(4);
  expect(projectWeight(80, 78)).toEqual([
    { week: 0, weightKg: 80 }, { week: 1, weightKg: 79.5 }, { week: 2, weightKg: 79 }, { week: 3, weightKg: 78.5 }, { week: 4, weightKg: 78 },
  ]);
});

test('ganho no ritmo padrão 0,25 kg/sem termina exatamente no alvo', () => {
  const p = projectWeight(70, 71.1);
  expect(weeksToTarget(70, 71.1)).toBe(5);
  expect(p).toHaveLength(6);
  expect(p[4].weightKg).toBe(71);
  expect(p[5]).toEqual({ week: 5, weightKg: 71.1 });
});

test('ritmo customizado e nunca passa do alvo', () => {
  const p = projectWeight(90, 85, 0.75);
  expect(p.at(-1)).toEqual({ week: 7, weightKg: 85 });
  for (let i = 1; i < p.length; i++) expect(p[i - 1].weightKg - p[i].weightKg).toBeLessThanOrEqual(0.75 + 0.05 + 1e-9) // arredondamento a 0,1;
  expect(p.every((x) => x.weightKg >= 85)).toBe(true);
});

test('alvo igual ao atual e ritmo inválido', () => {
  expect(projectWeight(70, 70)).toEqual([{ week: 0, weightKg: 70 }]);
  expect(weeksToTarget(70, 70)).toBe(0);
  expect(weeksToTarget(80, 79, 0)).toBe(2); // ritmo ≤ 0 usa o padrão
});

test('corpo leve perde mais devagar', () => {
  expect(weeksToTarget(55, 51)).toBe(11); // 0,385 kg por semana, não 0,5
});
