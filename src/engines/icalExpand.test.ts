import { expandEvents, icsToMs, parseIcs, parseIcsDate } from './icalExpand';

const TZ = -180; // America/Sao_Paulo
const utc = (y: number, m: number, d: number, h = 0, mi = 0) => Date.UTC(y, m - 1, d, h, mi);
const local = (y: number, m: number, d: number, h = 0, mi = 0) => utc(y, m, d, h, mi) + 180 * 60000;

const ICS = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'BEGIN:VEVENT',
  'UID:aula-1',
  'SUMMARY:Aula de anatomia\\, turma B',
  'LOCATION:Sala 3\\; bloco C',
  'DTSTART;TZID=America/Sao_Paulo:20261214T190000',
  'DTEND;TZID=America/Sao_Paulo:20261214T203000',
  'RRULE:FREQ=WEEKLY;BYDAY=MO,WE;COUNT=5',
  'EXDATE;TZID=America/Sao_Paulo:20261216T190000',
  'BEGIN:VALARM',
  'TRIGGER:-PT15M',
  'SUMMARY:alarme',
  'END:VALARM',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:reuniao',
  'SUMMARY:Reunião com',
  '  o time',
  'DTSTART:20261215T120000Z',
  'DTEND:20261215T130000Z',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:feriado',
  'SUMMARY:Feriado',
  'DTSTART;VALUE=DATE:20261225',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:sem-inicio',
  'SUMMARY:quebrado',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');

test('parseIcs: campos, escape, dobra de linha e VALARM ignorado', () => {
  const ev = parseIcs(ICS);
  expect(ev).toHaveLength(3);
  expect(ev[0]).toMatchObject({ uid: 'aula-1', summary: 'Aula de anatomia, turma B', location: 'Sala 3; bloco C' });
  expect(ev[0].dtstart).toEqual({ y: 2026, m: 12, d: 14, hh: 19, mi: 0, ss: 0, kind: 'tzid', tzid: 'America/Sao_Paulo' });
  expect(ev[0].rrule).toEqual({ freq: 'WEEKLY', interval: 1, count: 5, byDay: [1, 3] });
  expect(ev[0].exdates).toHaveLength(1);
  expect(ev[1].summary).toBe('Reunião com o time');
  expect(ev[1].dtstart.kind).toBe('utc');
  expect(ev[2].dtstart.kind).toBe('date');
});

test('expandEvents: semanal com COUNT e EXDATE no fuso injetado', () => {
  const out = expandEvents(parseIcs(ICS), utc(2026, 12, 1), utc(2027, 1, 31), TZ);
  const aula = out.filter((e) => e.uid.startsWith('aula-1'));
  // 14/12 seg, 16/12 qua (excluída, mas conta), 21/12, 23/12, 28/12 → 4 ocorrências
  expect(aula.map((e) => e.start)).toEqual([local(2026, 12, 14, 19), local(2026, 12, 21, 19), local(2026, 12, 23, 19), local(2026, 12, 28, 19)]);
  expect(aula[0]).toEqual({ uid: `aula-1:${local(2026, 12, 14, 19)}`, title: 'Aula de anatomia, turma B', location: 'Sala 3; bloco C', start: local(2026, 12, 14, 19), end: local(2026, 12, 14, 20, 30), recurring: true });
  expect(out.find((e) => e.uid === 'reuniao')).toEqual({ uid: 'reuniao', title: 'Reunião com o time', start: utc(2026, 12, 15, 12), end: utc(2026, 12, 15, 13), recurring: false });
  const fer = out.find((e) => e.uid === 'feriado')!;
  expect([fer.start, fer.end]).toEqual([local(2026, 12, 25), local(2026, 12, 26)]);
  expect(out.map((e) => e.start)).toEqual([...out.map((e) => e.start)].sort((a, b) => a - b));
});

test('range recorta ocorrências e eventos únicos', () => {
  const out = expandEvents(parseIcs(ICS), local(2026, 12, 21), local(2026, 12, 22), TZ);
  expect(out.map((e) => e.uid)).toEqual([`aula-1:${local(2026, 12, 21, 19)}`]);
});

const daily = (rule: string, extra: string[] = []) => parseIcs(['BEGIN:VEVENT', 'UID:d', 'SUMMARY:D', 'DTSTART:20260105T070000', 'DTEND:20260105T073000', `RRULE:${rule}`, ...extra, 'END:VEVENT'].join('\n'));

test('DAILY com INTERVAL e UNTIL (inclusivo), hora flutuante', () => {
  const out = expandEvents(daily('FREQ=DAILY;INTERVAL=2;UNTIL=20260111T100000Z'), utc(2026, 1, 1), utc(2026, 2, 1), TZ);
  expect(out.map((e) => e.start)).toEqual([local(2026, 1, 5, 7), local(2026, 1, 7, 7), local(2026, 1, 9, 7), local(2026, 1, 11, 7)]);
});

test('UNTIL como data, EXDATE como data e intervalo do range', () => {
  const out = expandEvents(daily('FREQ=DAILY;UNTIL=20260108', ['EXDATE;VALUE=DATE:20260106,20260107']), utc(2026, 1, 1), utc(2026, 2, 1), TZ);
  expect(out.map((e) => e.start)).toEqual([local(2026, 1, 5, 7), local(2026, 1, 8, 7)]);
});

test('WEEKLY sem BYDAY usa o dia do DTSTART, INTERVAL=2, sem fim corta no range', () => {
  const out = expandEvents(daily('FREQ=WEEKLY;INTERVAL=2'), local(2026, 1, 10), local(2026, 2, 10), TZ);
  expect(out.map((e) => e.start)).toEqual([local(2026, 1, 19, 7), local(2026, 2, 2, 7)]);
});

test('BYDAY anterior ao DTSTART na primeira semana é pulado; domingo', () => {
  const out = expandEvents(daily('FREQ=WEEKLY;BYDAY=SU,MO;COUNT=3'), utc(2026, 1, 1), utc(2026, 3, 1), TZ);
  expect(out.map((e) => e.start)).toEqual([local(2026, 1, 5, 7), local(2026, 1, 11, 7), local(2026, 1, 12, 7)]);
});

test('FREQ não suportada vira evento único; evento sem duração', () => {
  const ev = parseIcs('BEGIN:VEVENT\nUID:m\nSUMMARY:M\nDTSTART:20260105T070000Z\nRRULE:FREQ=MONTHLY\nEND:VEVENT');
  expect(ev[0].rrule).toBeUndefined();
  const out = expandEvents(ev, utc(2026, 1, 1), utc(2026, 2, 1), 0);
  expect(out).toEqual([{ uid: 'm', title: 'M', start: utc(2026, 1, 5, 7), end: utc(2026, 1, 5, 7), recurring: false }]);
  expect(expandEvents(ev, utc(2026, 1, 6), utc(2026, 2, 1), 0)).toEqual([]);
});

test('datas inválidas e helpers', () => {
  expect(parseIcsDate('2026-01-01')).toBeNull();
  expect(parseIcsDate('20260101T0700')).toMatchObject({ hh: 7, mi: 0, kind: 'floating' });
  expect(icsToMs({ y: 2026, m: 1, d: 1, hh: 0, mi: 0, ss: 0, kind: 'date' }, -180)).toBe(utc(2026, 1, 1, 3));
  expect(parseIcs('lixo sem dois pontos\nBEGIN:VEVENT\nUID:x\nDTSTART:bad\nEND:VEVENT')).toEqual([]);
});
