import { sleepStats } from './sleepStats';
const n = (date: string, minutes: number, bed?: number) => ({ date, minutes, bed });
test('média só das noites registradas na janela', () => {
  expect(sleepStats([n('2026-12-20', 400), n('2026-12-26', 480), n('2026-12-19', 60)], 420, '2026-12-26'))
    .toEqual({ nights: 2, avgMin: 440, varyMin: null, onGoal: 1 });
  expect(sleepStats([], 420, '2026-12-26').avgMin).toBeNull();
});
test('regularidade atravessa a meia-noite', () => {
  const s = sleepStats([n('2026-12-24', 480, 1410), n('2026-12-25', 480, 30), n('2026-12-26', 480, 1410)], 420, '2026-12-26');
  expect(s.varyMin).toBe(27);
});
