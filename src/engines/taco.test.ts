import { TACO, food } from './__fixtures__/taco';

test('TACO completa e valores de referência', () => {
  expect(TACO.length).toBe(597);
  expect(new Set(TACO.map((f) => f.id)).size).toBe(597);
  expect(food('Frango, peito, sem pele, grelhado')).toMatchObject({ kcal: 159, proteinG: 32 });
  expect(food('Arroz, tipo 1, cozido').kcal).toBe(128);
  for (const f of TACO) {
    for (const k of ['kcal', 'proteinG', 'carbsG', 'fatG'] as const) expect(f[k]).toBeGreaterThanOrEqual(0);
    expect(typeof f.group).toBe('string');
  }
});
