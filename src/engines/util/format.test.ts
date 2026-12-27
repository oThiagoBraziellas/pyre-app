import { fmtDur, fmtHM, fmtInt, fmtKg } from './format';
import { aiQuota, pushCap } from './limits';
import { addDaysIso, dayNumToIso, isoToDayNum, weekdayOf } from './date';

test.each([[2350, '2.350'], [0, '0'], [999, '999'], [1234567, '1.234.567'], [-2350, '-2.350'], [12.6, '13']])('fmtInt(%p)', (n, s) => expect(fmtInt(n)).toBe(s));
test.each([[1170, '19:30'], [0, '00:00'], [1439, '23:59'], [1440, '00:00'], [-30, '23:30'], [65, '01:05']])('fmtHM(%p)', (n, s) => expect(fmtHM(n)).toBe(s));
test.each([[438, '7h 18m'], [40, '40 min'], [120, '2h'], [425, '7h 05m'], [-5, '0 min']])('fmtDur(%p)', (n, s) => expect(fmtDur(n)).toBe(s));
test.each([[70, '70,0 kg'], [62.55, '62,6 kg'], [1250.4, '1.250,4 kg'], [-1.5, '-1,5 kg']])('fmtKg(%p)', (n, s) => expect(fmtKg(n)).toBe(s));

test('pushCap', () => {
  expect(pushCap(0)).toEqual({ allowed: true, remaining: 4 });
  expect(pushCap(3)).toEqual({ allowed: true, remaining: 1 });
  expect(pushCap(4)).toEqual({ allowed: false, remaining: 0 });
  expect(pushCap(9, 2)).toEqual({ allowed: false, remaining: 0 });
  expect(pushCap(-1, 2)).toEqual({ allowed: true, remaining: 2 });
});

test('aiQuota', () => {
  expect(aiQuota(3)).toEqual({ allowed: true, remaining: 2, used: 3, limit: 5, label: '3/5' });
  expect(aiQuota(5).allowed).toBe(false);
  expect(aiQuota(7).label).toBe('5/5');
  expect(aiQuota(-2, 3).label).toBe('0/3');
});

test('datas', () => {
  expect(weekdayOf('1970-01-01')).toBe(4);
  expect(weekdayOf('2026-12-14')).toBe(1); // segunda
  expect(weekdayOf('2026-12-13')).toBe(0);
  expect(addDaysIso('2026-12-31', 1)).toBe('2027-01-01');
  expect(addDaysIso('2024-03-01', -1)).toBe('2024-02-29');
  expect(dayNumToIso(isoToDayNum('2026-06-15'))).toBe('2026-06-15');
});
