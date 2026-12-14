import { readiness } from './readiness';

const d = (debtMin: number) => ({ debtMin, avg7dMin: 0, goalMin: 480, recoveryMinIfBedAt: 0 });

test.each([
  [0, 'normal', 0, 'Prontidão normal · Carga mantida'],
  [29, 'normal', 0, 'Prontidão normal · Carga mantida'],
  [30, 'reduzir', 15, 'Dívida de sono: 30 min. Aliviar 15% do volume hoje.'],
  [89, 'reduzir', 15, 'Dívida de sono: 89 min. Aliviar 15% do volume hoje.'],
  [90, 'reduzir', 30, 'Dívida de sono: 90 min. Aliviar 30% do volume hoje.'],
  [179, 'reduzir', 30, 'Dívida de sono: 179 min. Aliviar 30% do volume hoje.'],
  [180, 'descanso', 100, 'Dívida de sono: 180 min. Descanso recomendado hoje.'],
  [-10, 'normal', 0, 'Prontidão normal · Carga mantida'],
])('dívida %p', (debt, level, pct, message) => {
  expect(readiness(d(debt))).toEqual({ level, volumeCutPct: pct, message });
});

test('mensagens sem exclamação', () => {
  for (const x of [0, 40, 100, 200]) expect(readiness(d(x)).message).not.toContain('!');
});
