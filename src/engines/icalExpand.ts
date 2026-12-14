/**
 * Parser ICS mínimo e expansão de recorrência, sem dependências.
 * Suporta VEVENT com UID, SUMMARY, LOCATION, DTSTART/DTEND (UTC 'Z', TZID=..., flutuante,
 * VALUE=DATE), RRULE FREQ=DAILY|WEEKLY com INTERVAL, COUNT, UNTIL, BYDAY, e EXDATE.
 * Fuso: `tzOffsetMin` = hora local − UTC em minutos (São Paulo = −180). Horários com TZID ou
 * flutuantes são lidos como hora local nesse offset; datas (VALUE=DATE) viram meia-noite local.
 * Sem DTEND: evento de data dura 1 dia; com hora, dura 0.
 * Ocorrências recorrentes recebem uid `${uid}:${inícioMs}`. COUNT conta ocorrências desde
 * DTSTART, inclusive as removidas por EXDATE (RFC 5545). Semanas começam na segunda.
 */
import type { CalEvent, IcsDate, IcsRRule, RawEvent, Weekday } from './types';

const MIN = 60000;
const DAY = 86400000;
const DAYS: Record<string, Weekday> = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
const MAX_ITER = 10000;

function unfold(text: string): string[] {
  return text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\n[ \t]/g, '').split('\n');
}

function unescape(v: string): string {
  return v.replace(/\\([\\;,nN])/g, (_, c: string) => (c === 'n' || c === 'N' ? '\n' : c));
}

interface Prop { name: string; params: Record<string, string>; value: string }

function parseLine(line: string): Prop | null {
  const colon = line.search(/:(?=(?:[^"]*"[^"]*")*[^"]*$)/);
  if (colon < 0) return null;
  const [name, ...ps] = line.slice(0, colon).split(';');
  const params: Record<string, string> = {};
  for (const p of ps) {
    const eq = p.indexOf('=');
    if (eq > 0) params[p.slice(0, eq).toUpperCase()] = p.slice(eq + 1).replace(/^"|"$/g, '');
  }
  return { name: name.toUpperCase(), params, value: line.slice(colon + 1) };
}

export function parseIcsDate(value: string, params: Record<string, string> = {}): IcsDate | null {
  const m = value.trim().match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/);
  if (!m) return null;
  const [, y, mo, d, hh, mi, ss, z] = m;
  const base = { y: +y, m: +mo, d: +d, hh: hh ? +hh : 0, mi: mi ? +mi : 0, ss: ss ? +ss : 0 };
  if (!hh || params.VALUE === 'DATE') return { ...base, kind: 'date' };
  if (z) return { ...base, kind: 'utc' };
  if (params.TZID) return { ...base, kind: 'tzid', tzid: params.TZID };
  return { ...base, kind: 'floating' };
}

function parseRRule(v: string): IcsRRule | undefined {
  const kv: Record<string, string> = {};
  for (const part of v.split(';')) {
    const [k, val] = part.split('=');
    if (k && val !== undefined) kv[k.toUpperCase()] = val;
  }
  if (kv.FREQ !== 'DAILY' && kv.FREQ !== 'WEEKLY') return undefined;
  const r: IcsRRule = { freq: kv.FREQ, interval: Math.max(1, Number(kv.INTERVAL) || 1) };
  if (kv.COUNT) r.count = Number(kv.COUNT);
  if (kv.UNTIL) r.until = parseIcsDate(kv.UNTIL) ?? undefined;
  if (kv.BYDAY) {
    const days = kv.BYDAY.split(',').map((d) => DAYS[d.trim().slice(-2).toUpperCase()]).filter((d) => d !== undefined);
    if (days.length) r.byDay = [...new Set(days)].sort((a, b) => a - b) as Weekday[];
  }
  return r;
}

export function parseIcs(text: string): RawEvent[] {
  const out: RawEvent[] = [];
  let cur: Partial<RawEvent> | null = null;
  let depth = 0;
  for (const line of unfold(text)) {
    const p = parseLine(line);
    if (!p) continue;
    if (p.name === 'BEGIN' && p.value.toUpperCase() === 'VEVENT') { cur = { exdates: [] }; depth = 0; continue; }
    if (!cur) continue;
    if (p.name === 'BEGIN') { depth++; continue; } // VALARM etc.
    if (p.name === 'END' && depth > 0) { depth--; continue; }
    if (p.name === 'END' && p.value.toUpperCase() === 'VEVENT') {
      if (cur.dtstart) out.push({ uid: cur.uid ?? '', summary: cur.summary ?? '', exdates: cur.exdates ?? [], dtstart: cur.dtstart, ...(cur.location ? { location: cur.location } : {}), ...(cur.dtend ? { dtend: cur.dtend } : {}), ...(cur.rrule ? { rrule: cur.rrule } : {}) });
      cur = null;
      continue;
    }
    if (depth > 0) continue;
    switch (p.name) {
      case 'UID': cur.uid = p.value.trim(); break;
      case 'SUMMARY': cur.summary = unescape(p.value); break;
      case 'LOCATION': cur.location = unescape(p.value); break;
      case 'DTSTART': cur.dtstart = parseIcsDate(p.value, p.params) ?? undefined; break;
      case 'DTEND': cur.dtend = parseIcsDate(p.value, p.params) ?? undefined; break;
      case 'RRULE': cur.rrule = parseRRule(p.value); break;
      case 'EXDATE':
        for (const v of p.value.split(',')) {
          const d = parseIcsDate(v, p.params);
          if (d) cur.exdates!.push(d);
        }
        break;
    }
  }
  return out;
}

/** Epoch ms de uma data ICS, interpretando hora local pelo offset injetado. */
export function icsToMs(d: IcsDate, tzOffsetMin: number): number {
  const wall = Date.UTC(d.y, d.m - 1, d.d, d.hh, d.mi, d.ss);
  return d.kind === 'utc' ? wall : wall - tzOffsetMin * MIN;
}

function occurrenceStarts(ev: RawEvent, startMs: number, rangeEndMs: number, tzOffsetMin: number): number[] {
  const r = ev.rrule!;
  const until = r.until ? icsToMs(r.until.kind === 'date' ? { ...r.until, hh: 23, mi: 59, ss: 59 } : r.until, tzOffsetMin) : Infinity;
  const localStart = startMs + tzOffsetMin * MIN; // relógio local como se fosse UTC
  const dayStart = Math.floor(localStart / DAY);
  const timeOfDay = localStart - dayStart * DAY;
  const out: number[] = [];
  let produced = 0;
  const emit = (dayNum: number): boolean => {
    const s = dayNum * DAY + timeOfDay - tzOffsetMin * MIN;
    if (s < startMs) return true;
    if (s > until || s >= rangeEndMs || (r.count !== undefined && produced >= r.count)) return false;
    produced++;
    out.push(s);
    return true;
  };
  if (r.freq === 'DAILY') {
    for (let i = 0; i < MAX_ITER; i++) if (!emit(dayStart + i * r.interval)) break;
    return out;
  }
  const wd = (((dayStart + 4) % 7) + 7) % 7;
  const monday = dayStart - ((wd + 6) % 7);
  const byDay = r.byDay ?? [wd as Weekday];
  const offsets = byDay.map((d) => (d + 6) % 7).sort((a, b) => a - b);
  outer: for (let w = 0; w < MAX_ITER; w++) {
    for (const o of offsets) if (!emit(monday + w * 7 * r.interval + o)) break outer;
  }
  return out;
}

export function expandEvents(raw: RawEvent[], rangeStartMs: number, rangeEndMs: number, tzOffsetMin: number): CalEvent[] {
  const out: CalEvent[] = [];
  for (const ev of raw) {
    const start = icsToMs(ev.dtstart, tzOffsetMin);
    const end = ev.dtend ? icsToMs(ev.dtend, tzOffsetMin) : start + (ev.dtstart.kind === 'date' ? DAY : 0);
    const dur = Math.max(0, end - start);
    const base = { title: ev.summary, ...(ev.location ? { location: ev.location } : {}) };
    const overlaps = (s: number) => (dur === 0 ? s >= rangeStartMs && s < rangeEndMs : s < rangeEndMs && s + dur > rangeStartMs);
    if (!ev.rrule) {
      if (overlaps(start)) out.push({ uid: ev.uid, ...base, start, end: start + dur, recurring: false });
      continue;
    }
    const exMs = new Set(ev.exdates.filter((d) => d.kind !== 'date').map((d) => icsToMs(d, tzOffsetMin)));
    const exDays = new Set(ev.exdates.filter((d) => d.kind === 'date').map((d) => Date.UTC(d.y, d.m - 1, d.d) / DAY));
    for (const s of occurrenceStarts(ev, start, rangeEndMs, tzOffsetMin)) {
      if (exMs.has(s) || exDays.has(Math.floor((s + tzOffsetMin * MIN) / DAY)) || !overlaps(s)) continue;
      out.push({ uid: `${ev.uid}:${s}`, ...base, start: s, end: s + dur, recurring: true });
    }
  }
  return out.sort((a, b) => a.start - b.start || a.uid.localeCompare(b.uid));
}
