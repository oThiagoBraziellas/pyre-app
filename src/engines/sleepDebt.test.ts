import { sleepDebt } from './sleepDebt';
import { readiness } from './readiness';
import type { SleepLog } from './types';

const week: SleepLog[] = [
  { date: '2026-12-08', minutes: 420 }, { date: '2026-12-09', minutes: 420 },
  { date: '2026-12-10', minutes: 413 }, { date: '2026-12-11', minutes: 413 },
  { date: '2026-12-12', minutes: 460 }, { date: '2026-12-13', minutes: 460 }, { date: '2026-12-14', minutes: 480 },
];

test('exemplo da tela: média 7h18m, dívida 40 min, dormir 22:45 recupera 45', () => {
  const d = sleepDebt(week, 480, '2026-12-14', 22 * 60 + 45, 7 * 60 + 30);
  expect(d).toEqual({ debtMin: 40, avg7dMin: 438, goalMin: 480, recoveryMinIfBedAt: 45 });
  expect(readiness(d).message).toBe('Dívida de sono: 40 min. Aliviar 15% do volume hoje.');
});

test('ignora noites fora da janela e futuras, soma registros do mesmo dia', () => {
  const logs: SleepLog[] = [
    { date: '2026-12-01', minutes: 100 }, { date: '2026-12-15', minutes: 100 },
    { date: '2026-12-14', minutes: 300 }, { date: '2026-12-14', minutes: 60 },
  ];
  const d = sleepDebt(logs, 480, '2026-12-14', 23 * 60, 7 * 60);
  expect(d.avg7dMin).toBe(360);
  expect(d.debtMin).toBe(120);
  expect(d.recoveryMinIfBedAt).toBe(0); // 23:00→07:00 = 8h, nada acima da meta
});

test('dívida limitada a 240 e sem dívida não há recuperação', () => {
  const bad: SleepLog[] = [{ date: '2026-12-12', minutes: 200 }, { date: '2026-12-13', minutes: 200 }, { date: '2026-12-14', minutes: 200 }];
  expect(sleepDebt(bad, 480, '2026-12-14', 22 * 60, 7 * 60).debtMin).toBe(240);
  const good = sleepDebt([{ date: '2026-12-14', minutes: 500 }], 480, '2026-12-14', 22 * 60, 7 * 60);
  expect(good).toEqual({ debtMin: 0, avg7dMin: 500, goalMin: 480, recoveryMinIfBedAt: 0 });
});

test('sem registros', () => {
  expect(sleepDebt([], 480, '2026-12-14', 22 * 60, 7 * 60)).toEqual({ debtMin: 0, avg7dMin: 0, goalMin: 480, recoveryMinIfBedAt: 0 });
});

test('deitar após a meia-noite', () => {
  const d = sleepDebt([{ date: '2026-12-14', minutes: 400 }], 420, '2026-12-14', 30, 8 * 60);
  expect(d.recoveryMinIfBedAt).toBe(30); // 00:30→08:00 = 450 − 420
});
