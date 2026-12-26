import { weekStreak } from './consistency';
test('semana atual incompleta não quebra', () => expect(weekStreak([1, 3, 3, 0, 0], 3)).toEqual({ weeks: 2, forgiven: false }));
test('uma falha é perdoada, duas não', () => {
  expect(weekStreak([3, 3, 1, 3, 3, 0, 0], 3)).toEqual({ weeks: 4, forgiven: true });
  expect(weekStreak([3, 0, 0, 3], 3)).toEqual({ weeks: 1, forgiven: false });
});
test('segunda falha em menos de 4 semanas encerra', () => expect(weekStreak([3, 0, 3, 0, 3], 3)).toEqual({ weeks: 2, forgiven: true }));
test('vazio e meta zero', () => {
  expect(weekStreak([], 3).weeks).toBe(0);
  expect(weekStreak([5], 0).weeks).toBe(0);
});
