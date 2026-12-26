import { bestRun, heartZones, maxHeart, predictTime, waistRatio } from './cardio';
import { CHALLENGES, challengeProgress } from './desafios';

it('prevê tempo pela fórmula e recusa o que ela não cobre', () => {
  expect(predictTime(5000, 1500, 10000)).toBe(Math.round(1500 * 2 ** 1.06));
  expect(predictTime(5000, 1500, 5000)).toBe(1500);
  expect(predictTime(500, 100, 5000)).toBeNull();
  expect(predictTime(5000, 3600, 42195)).toBeNull();
});
it('acha a melhor corrida pelo rendimento, não pela distância', () => {
  const fast = { distanceM: 5000, activeSec: 1400 }; const long = { distanceM: 12000, activeSec: 5000 };
  expect(bestRun([long, fast])).toBe(fast); expect(bestRun([])).toBeNull();
});
it('zonas seguem a idade', () => { expect(maxHeart(30)).toBe(187); expect(heartZones(30)[1]).toEqual({ name: 'Moderado', from: 120, to: 142 }); });
it('cintura pela altura', () => { expect(waistRatio(80, 180)).toBe(0.44); expect(waistRatio(0, 180)).toBeNull(); });

describe('desafio', () => {
  const c = CHALLENGES.find((x) => x.id === 'treinos-12')!;
  const day = (n: number) => `2026-12-${String(n).padStart(2, '0')}`;
  const logs = Array.from({ length: 12 }, (_, n) => ({ date: day(n + 1), measure: 'treinos' as const, value: 1 }));
  it('só conta o que aconteceu dentro do prazo e da medida', () => {
    expect(challengeProgress(c, day(5), logs, day(12))).toEqual({ value: 8, part: 8 / 12, left: 23, state: 'andando' });
    expect(challengeProgress(c, day(1), [...logs, { date: day(2), measure: 'km', value: 9 }], day(12)).state).toBe('feito');
    expect(challengeProgress(c, '2026-10-01', logs, day(12))).toMatchObject({ value: 0, left: 0, state: 'acabou' });
  });
});
