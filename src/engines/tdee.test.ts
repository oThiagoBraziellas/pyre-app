import { ACTIVITY_FACTORS, tdee } from './tdee';

test('fatores fixos', () => {
  expect(ACTIVITY_FACTORS).toEqual({ sedentario: 1.2, leve: 1.375, moderado: 1.55, alto: 1.725, atleta: 1.9 });
  expect(tdee(1500, 'sedentario')).toBe(1800);
  expect(tdee(1330, 'leve')).toBe(1829);
});
