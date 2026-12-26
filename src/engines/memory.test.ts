import { fromSm2, isDue, memoryOf, newMemory, preview, review, waitLabel } from './memory';

const NOW = 1_800_000_000_000;
const DAY = 86400000;

test('cartão novo vence agora e volta logo quando errado', () => {
  const m = newMemory(NOW);
  expect(isDue({ memory: m }, NOW)).toBe(true);
  expect(review(m, 0, NOW).due - NOW).toBeLessThan(3600000);
  expect(review(m, 3, NOW).due - NOW).toBeGreaterThanOrEqual(DAY);
});
test('converte SM-2 sem perder a data nem o histórico', () => {
  const m = fromSm2({ id: 'a', ease: 2.5, intervalDays: 10, reps: 4, dueAt: NOW });
  expect(m).toMatchObject({ due: NOW, stability: 10, difficulty: 5, reps: 4, last: NOW - 10 * DAY });
  expect(review(m, 2, NOW).due - NOW).toBeGreaterThan(10 * DAY);
  expect(fromSm2({ id: 'b', ease: 1.3, intervalDays: 3, reps: 2, dueAt: NOW }).difficulty).toBe(10);
});
test('notas em ordem e erro conta como lapso', () => {
  const m = memoryOf({ sm2: { id: 'a', ease: 2.5, intervalDays: 10, reps: 4, dueAt: NOW } });
  const due = ([0, 1, 2, 3] as const).map((g) => review(m, g, NOW).due);
  expect([...due].sort((a, b) => a - b)).toEqual(due);
  expect(review(m, 0, NOW).lapses).toBe(1);
  expect(preview(m, NOW)).toHaveLength(4);
});
test('sobrevive a JSON', () => {
  const m = review(newMemory(NOW), 2, NOW);
  expect(review(JSON.parse(JSON.stringify(m)), 2, m.due)).toEqual(review(m, 2, m.due));
});
test.each([[60000, '1 min'], [7200000, '2 h'], [4 * DAY, '4 d'], [30 * DAY, '1 mês'], [730 * DAY, '2 anos']])('rótulo %p', (ms, s) => expect(waitLabel(ms)).toBe(s));
