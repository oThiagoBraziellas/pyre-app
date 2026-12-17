import { constancia, milestones } from './constancia';
import { addDaysIso } from './util/date';

const today = '2026-12-17';
const dates = Array.from({ length: 366 }, (_, i) => addDaysIso(today, -i));

test.each(milestones)('marco de %i dias, sem antecipar o seguinte', n => {
  const stage = milestones.indexOf(n);
  expect(constancia(dates.slice(0, n), today)).toEqual({ days: n, stage, next: milestones[stage + 1] });
  if (n) expect(constancia(dates.slice(0, n - 1), today).stage).toBe(stage - 1);
});

test('considera só um registro por dia, sem cobrar hoje ou contar o futuro', () => {
  expect(constancia([dates[1], dates[1], dates[2], dates[4], '2026-12-18'], today).days).toBe(2);
  expect(constancia([dates[2]], today).days).toBe(0);
});

test('descansos entre treinos preservam a sequência sem somar dias fictícios', () => {
  expect(constancia([today, dates[3]], today, [], [1, 4]).days).toBe(2);
  expect(constancia([today, dates[3]], today, [], [1, 2, 4]).days).toBe(1);
});

test('a pausa vale desde o início até a véspera da retomada', () => {
  const from = dates[2];
  expect(constancia([dates[3]], today, [{ from }]).days).toBe(1);
  expect(constancia([dates[3], today], today, [{ from, until: today }]).days).toBe(2);
  expect(constancia([dates[3], today], today, [{ from, until: dates[1] }]).days).toBe(1);
});

test('ignora registros inválidos durante uma pausa aberta', () => {
  expect(constancia(['', '0000-00-00', '2026-02-31', today], today, [{ from: '' }]).days).toBe(1);
});
