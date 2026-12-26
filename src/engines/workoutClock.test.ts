import { changeRest, restLeft, toggleRest } from './workoutClock';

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
