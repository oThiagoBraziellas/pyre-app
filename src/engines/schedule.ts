import type { AgendaEvent } from '../state/models';
import { todayISO, nowMin } from '../state/time';
import type { Block, Interval } from './types';
import { subtract } from './freeWindows';
import { addDaysIso } from './util/date';

export const cycles = { once: 0, daily: 1, weekly: 7, '12x36': 2, '24x48': 3, '24x72': 4 };
export type Cycle = keyof typeof cycles;
export const labels: Record<Cycle, string> = {
  once: 'Uma vez', daily: 'Todo dia', weekly: 'Semanal', '12x36': '12×36', '24x48': '24×48', '24x72': '24×72',
};
export const cycleOf = (e?: AgendaEvent): Cycle => e?.cycle ?? (e?.daily ? 'daily' : 'once');
export const shiftMinutes = (c: Cycle) => c === '12x36' ? 720 : c === '24x48' || c === '24x72' ? 1440 : 0;
export const localTime = (date: string, minute = 0) => {
  const [y,m,d] = date.split('-').map(Number);
  return new Date(y,m-1,d,0,minute).getTime();
};
const ordinal = (date: string) => Date.parse(date + 'T00:00:00Z') / 86400000;
export const minOfDay = (ms: number) => nowMin(new Date(ms));
export type Occurrence = AgendaEvent & { fromMin: number; toMin: number; continued: boolean };

// Mantém a identidade da série e recorta somente o trecho visível na data local.
export function eventsForDay(date: string, events: AgendaEvent[]): Occurrence[] {
  const from = localTime(date), to = localTime(date, 1440);
  const out: Occurrence[] = [];
  for (const e of events) {
    const add = (start: number, end: number) => {
      if (start >= to || end <= from || end <= start) return;
      out.push({ ...e, start, end, continued: start < from,
        fromMin: start < from ? 0 : minOfDay(start), toMin: end >= to ? 1440 : minOfDay(end) });
    };
    const cycle = cycleOf(e), days = cycles[cycle];
    if (!days || e.source !== 'local') { add(e.start, e.end); continue; }
    const elapsed = ordinal(date) - ordinal(todayISO(new Date(e.start)));
    const time = minOfDay(e.start);
    const length = shiftMinutes(cycle) || (minOfDay(e.end) - time + 1440) % 1440 || 1440;
    for (const offset of [-1, 0]) {
      if (elapsed + offset < 0 || (elapsed + offset) % days || e.skip?.includes(addDaysIso(date, offset))) continue;
      add(localTime(date, time + offset * 1440), localTime(date, time + length + offset * 1440));
    }
  }
  return out.sort((a,b) => a.start - b.start);
}

export function daySummary(blocks: Block[], work: Interval | Interval[] | null | undefined, wake: number, bed: number, now: number) {
  const busy = blocks.filter(b => b.status !== 'pulado').map(b => ({start:b.start, end:b.start+b.durationMin}));
  busy.push(...[work ?? []].flat());
  const free = subtract({start:Math.max(now,wake), end:bed > wake ? bed : 1440}, busy)
    .filter(w => w.end-w.start >= 20);
  const conflict = blocks.find(b => b.status === 'pendente' && !b.fixed &&
    ['treino','estudo','revisao'].includes(b.kind) && b.start+b.durationMin > now &&
    blocks.some(e => e.kind === 'evento' && e.status !== 'pulado' &&
      e.start < b.start+b.durationMin && b.start < e.start+e.durationMin));
  return { free, conflict };
}

// Reserva cada encaixe antes de procurar o próximo. Nunca desloca o plano de amanhã.
export function carrySlots(existing: Block[], pending: Block[], work: Interval | Interval[] | null, wake: number, bed: number, selected: Record<string, boolean>) {
  const occupied = existing.filter(b => b.status !== 'pulado').map(b => ({start:b.start,end:b.start+b.durationMin}));
  occupied.push(...[work ?? []].flat());
  const slots = new Map<string, Block>();
  for (const b of pending) {
    const gap = subtract({start:wake, end:bed > wake ? bed : 1440}, occupied)
      .find(w => w.end-w.start >= b.durationMin);
    if (!gap) continue;
    const id = b.id + '-adiado';
    if (existing.some(e => e.id === id)) continue;
    slots.set(b.id,{...b,id,start:gap.start,status:'pendente'});
    if (selected[b.id] !== false) occupied.push({start:gap.start,end:gap.start+b.durationMin});
  }
  return slots;
}

/** Horário livre mais perto do preferido; em empate, o mais cedo. */
export function slotNear(blocks: Block[], work: Interval[], wake: number, bed: number, duration: number, preferred: number): number | undefined {
  const busy = [...blocks.filter(b => b.status !== 'pulado').map(b => ({start:b.start,end:b.start+b.durationMin})), ...work];
  return subtract({start:wake, end:bed > wake ? bed : 1440}, busy).filter(w => w.end-w.start >= duration)
    .map(w => Math.min(Math.max(preferred, w.start), w.end-duration))
    .sort((a,b) => Math.abs(a-preferred)-Math.abs(b-preferred) || a-b)[0];
}
