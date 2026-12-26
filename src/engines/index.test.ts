import * as engines from './index';

test('index reexporta todos os motores', () => {
  for (const fn of ['bmr', 'tdee', 'macroTargets', 'projectWeight', 'weeksToTarget', 'sleepStats', 'readiness', 'adjustLoad', 'nextTemplate',
    'sessionMetrics', 'review', 'preview', 'newMemory', 'isDue', 'suggestLoad', 'weekStreak', 'runMetrics', 'freeWindows', 'replan', 'nowBlock', 'nutrientsOf', 'swapOptions',
    'parseMeal', 'normalize', 'search', 'parseIcs', 'expandEvents', 'pushCap', 'aiQuota', 'fmtHM', 'fmtDur', 'fmtKg', 'fmtInt']) {
    expect(typeof (engines as Record<string, unknown>)[fn]).toBe('function');
  }
});
