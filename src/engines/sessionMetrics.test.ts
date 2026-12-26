import { sessionMetrics } from './sessionMetrics';
import type { SetLog } from './types';

const logs: SetLog[] = [
  { exerciseId: 'supino', name: 'Supino reto', weightKg: 60, reps: 10, done: true },
  { exerciseId: 'supino', name: 'Supino reto', weightKg: 65, reps: 8, done: true },
  { exerciseId: 'remada', name: 'Remada', weightKg: 50, reps: 10, done: true },
  { exerciseId: 'rosca', name: 'Rosca', weightKg: 12, reps: 12, done: true },
  { exerciseId: 'rosca', name: 'Rosca', weightKg: 14, reps: 10, done: false },
];

test('volume, delta, kcal e destaques', () => {
  const m = sessionMetrics(logs, 6, 3300, 70, 1500, { supino: 62.5, remada: 45, rosca: 14 });
  // volume = 600 + 520 + 500 + 144 = 1764; kcal = 3,5 × 70 × 0,9167 h = 224,6 → 220
  expect(m).toEqual({
    durationSec: 3300, volumeKg: 1764, volumeDeltaKg: 264, setsDone: 4, setsPlanned: 6, kcalEst: 220, met: 3.5,
    highlights: [
      { exerciseId: 'remada', name: 'Remada', deltaKg: 5 },
      { exerciseId: 'supino', name: 'Supino reto', deltaKg: 2.5 },
    ],
  });
});

test('primeira sessão: delta nulo e sem destaques', () => {
  const m = sessionMetrics(logs, 6, 3600, 80, null, {});
  expect(m.volumeDeltaKg).toBeNull();
  expect(m.highlights).toEqual([]);
  expect(m.kcalEst).toBe(280);
});

test('sem séries feitas', () => {
  const m = sessionMetrics([], 3, -10, 70, 100, {});
  expect(m.volumeKg).toBe(0);
  expect(m.volumeDeltaKg).toBe(-100);
  expect(m.kcalEst).toBe(0);
});

test('empate de ganho ordena por id', () => {
  const m = sessionMetrics([
    { exerciseId: 'b', name: 'B', weightKg: 12, reps: 1, done: true },
    { exerciseId: 'a', name: 'A', weightKg: 12, reps: 1, done: true },
  ], 2, 60, 70, null, { a: 10, b: 10 });
  expect(m.highlights.map((h) => h.exerciseId)).toEqual(['a', 'b']);
});
