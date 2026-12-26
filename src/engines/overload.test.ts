import { suggestLoad, weeklyVolume, type DoneSet } from './overload';

const sets = (weightKg: number, reps: number[], effort?: DoneSet['effort']): DoneSet[] => reps.map((r) => ({ weightKg, reps: r, effort }));

test('sem histórico não inventa carga', () => {
  expect(suggestLoad([], 10, 0)).toBeNull();
  expect(suggestLoad([[]], 10, 0)).toBeNull();
});
test('fechou a faixa: sobe a menor carga e volta ao começo dela', () => {
  expect(suggestLoad([sets(50, [10, 10, 10])], 10, 3)).toMatchObject({ weightKg: 52.5, reps: 8 });
  expect(suggestLoad([sets(8, [12, 12])], 12, 3)).toMatchObject({ weightKg: 9, reps: 10 });
});
test('difícil ou incompleto: mantém', () => {
  expect(suggestLoad([sets(50, [10, 10], 'dificil')], 10, 3)).toMatchObject({ weightKg: 50, reps: 10 });
  expect(suggestLoad([sets(50, [10, 9, 8])], 10, 3)).toMatchObject({ weightKg: 50, reps: 9 });
});
test('duas quedas aliviam 5%; volta de pausa alivia 10%', () => {
  expect(suggestLoad([sets(50, [6]), sets(50, [6])], 10, 3)?.weightKg).toBe(47.5);
  expect(suggestLoad([sets(50, [10])], 10, 30)?.weightKg).toBe(45);
});
test('peso corporal sobe por repetição', () => {
  expect(suggestLoad([sets(0, [15, 15])], 15, 3)).toMatchObject({ weightKg: 0, reps: 16 });
  expect(suggestLoad([sets(0, [15, 11])], 15, 3)?.reps).toBe(15);
});
test('série indireta conta meia', () => {
  expect(weeklyVolume([{ muscle: 'Peito', compound: true }, { muscle: 'Tríceps', compound: false }])).toEqual({ Peito: 1, Tríceps: 1.5, Ombro: 0.5 });
});
