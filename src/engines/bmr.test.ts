import { bmr } from './bmr';
import { tdee } from './tdee';
import { macroTargets } from './macros';
import type { Body } from './types';

const man: Body = { sex: 'M', weightKg: 70, heightCm: 175, ageYears: 30 };
const woman: Body = { sex: 'F', weightKg: 60, heightCm: 165, ageYears: 28 };

test.each([
  [man, 1649], // 700 + 1093,75 − 150 + 5 = 1648,75
  [woman, 1330], // 600 + 1031,25 − 140 − 161 = 1330,25
  [{ sex: 'M', weightKg: 90.5, heightCm: 182, ageYears: 45 } as Body, 1823], // 905 + 1137,5 − 225 + 5 = 1822,5
])('bmr %#', (b, expected) => expect(bmr(b)).toBe(expected));

test.each([
  ['sedentario', 1979], ['leve', 2267], ['moderado', 2556], ['alto', 2845], ['atleta', 3133],
] as const)('tdee %s', (lvl, kcal) => expect(tdee(1649, lvl)).toBe(kcal));

test('macros hipertrofia', () => {
  // tdee moderado 2556 → +10% = 2812; P 112, G 63, C (2812−448−567)/4 = 449
  expect(macroTargets(man, 'moderado', 'hipertrofia')).toEqual({ kcal: 2812, proteinG: 112, fatG: 63, carbsG: 449, waterMl: 2450 });
});

test('macros perda usa 2,0 g/kg', () => {
  const m = macroTargets(man, 'moderado', 'perda');
  expect(m.kcal).toBe(Math.round(2556 * 0.8));
  expect(m.proteinG).toBe(140);
});

test('macros manutenção e performance', () => {
  expect(macroTargets(man, 'moderado', 'manutencao').kcal).toBe(2556);
  expect(macroTargets(man, 'moderado', 'performance').kcal).toBe(Math.round(2556 * 1.05));
});

test('água arredonda a 50 ml e carbo nunca negativo', () => {
  expect(macroTargets(woman, 'leve', 'manutencao').waterMl).toBe(2100);
  const tiny = macroTargets({ sex: 'F', weightKg: 150, heightCm: 100, ageYears: 90 }, 'sedentario', 'perda');
  expect(tiny.carbsG).toBeGreaterThanOrEqual(0);
});

test('com peso alto os macros continuam cabendo nas calorias', () => {
  const m = macroTargets({ sex: 'F', weightKg: 130, heightCm: 170, ageYears: 40 }, 'sedentario', 'perda');
  expect(m.proteinG * 4 + m.fatG * 9 + m.carbsG * 4).toBeLessThanOrEqual(m.kcal + 4);
  expect(m.carbsG).toBeGreaterThan(130);
  expect(m.waterMl).toBeLessThan(3000);
});

test('o corte respeita o gasto em repouso, o piso e quem já está abaixo da faixa', () => {
  const small = { sex: 'F' as const, weightKg: 50, heightCm: 155, ageYears: 60 };
  expect(macroTargets(small, 'sedentario', 'perda').kcal).toBe(macroTargets(small, 'sedentario', 'manutencao').kcal);
  const thin = { sex: 'F' as const, weightKg: 48, heightCm: 170, ageYears: 25 };
  expect(macroTargets(thin, 'leve', 'perda')).toEqual(macroTargets(thin, 'leve', 'manutencao'));
});
