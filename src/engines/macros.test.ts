import { GOAL_KCAL_ADJ, macroTargets } from './macros';

test('ajustes por meta', () => {
  expect(GOAL_KCAL_ADJ).toEqual({ hipertrofia: 0.1, perda: -0.2, manutencao: 0, performance: 0.05 });
});

test('mulher 60 kg manutenção leve', () => {
  // bmr 1330 · leve → 1829; P 96, G 54, C (1829−384−486)/4 = 239,75 → 240; água 2100
  expect(macroTargets({ sex: 'F', weightKg: 60, heightCm: 165, ageYears: 28 }, 'leve', 'manutencao'))
    .toEqual({ kcal: 1829, proteinG: 96, fatG: 54, carbsG: 240, waterMl: 2100 });
});
