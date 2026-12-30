import { changeRest, forgottenAt, restLeft, toggleRest } from './workoutClock';

it('retoma pelo relógio real, inclusive após suspensão', () => {
  const rest = { total: 60, deadline: 60000 };
  expect(restLeft(rest, 43210)).toBe(17);
  expect(restLeft(rest, 70000)).toBe(0);
  const paused = toggleRest(rest, 5000);
  expect(restLeft(paused, 70000)).toBe(55);
  const extended = changeRest(paused, 15, 70000);
  expect(extended.total).toBe(70);
  expect(restLeft(toggleRest(extended, 80000), 85000)).toBe(65);
  expect(restLeft(changeRest(rest, -15, 55000), 55000)).toBe(1);
});

it('treino esquecido aberto para na última série, não na hora em que o app voltou', () => {
  const min = 60000, open = { startedAt: 0, sets: [{ done: true }, { done: true }, { done: false }] };
  expect(forgottenAt({ ...open, seenAt: 40 * min }, 100 * min)).toBeNull();
  expect(forgottenAt({ ...open, seenAt: 40 * min }, 26 * 60 * min)).toBe(40 * min);
  expect(forgottenAt(open, 26 * 60 * min)).toBe(6 * min);
  expect(forgottenAt({ ...open, pausedAt: 40 * min }, 26 * 60 * min)).toBeNull();
  // Retomado no dia seguinte: conta de novo a partir da retomada.
  expect(forgottenAt({ ...open, pausedMs: 24 * 60 * min, seenAt: 25 * 60 * min }, 26 * 60 * min)).toBeNull();
});
