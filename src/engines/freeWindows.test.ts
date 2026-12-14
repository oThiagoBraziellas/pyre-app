import { dayBounds, freeWindows, subtract } from './freeWindows';
import type { ProtectedWindows } from './types';

const w: ProtectedWindows = { wakeMin: 6 * 60, bedtimeMin: 23 * 60, work: { start: 9 * 60, end: 18 * 60 }, training: { start: 18 * 60 + 30, end: 20 * 60 } };

test('dia de trabalho com evento à noite', () => {
  expect(freeWindows(w, [{ start: 20 * 60, end: 21 * 60 }], 0)).toEqual([
    { start: 360, end: 540 }, { start: 1080, end: 1200 }, { start: 1260, end: 1380 },
  ]);
});

test('começa no from e respeita o limite do deitar', () => {
  expect(freeWindows(w, [], 19 * 60)).toEqual([{ start: 1140, end: 1380 }]);
  expect(freeWindows(w, [], 23 * 60)).toEqual([]);
  expect(freeWindows({ wakeMin: 420, bedtimeMin: 1380 }, [{ start: 400, end: 1400 }], 0)).toEqual([]);
});

test('deitar após a meia-noite vai até 24:00; intervalos sobrepostos e vazios', () => {
  expect(dayBounds({ wakeMin: 600, bedtimeMin: 60 })).toEqual({ start: 600, end: 1440 });
  expect(freeWindows({ wakeMin: 600, bedtimeMin: 60 }, [{ start: 700, end: 800 }, { start: 750, end: 900 }, { start: 1000, end: 1000 }], 0))
    .toEqual([{ start: 600, end: 700 }, { start: 900, end: 1440 }]);
});

test('subtract', () => {
  expect(subtract({ start: 0, end: 100 }, [{ start: 150, end: 200 }, { start: -10, end: 10 }])).toEqual([{ start: 10, end: 100 }]);
  expect(subtract({ start: 0, end: 100 }, [{ start: 90, end: 120 }])).toEqual([{ start: 0, end: 90 }]);
});
