import { addDaysIso, weekdayOf } from './util/date';

export const milestones = [0, 1, 3, 7, 14, 30, 60, 100, 365] as const;

type Pause = { from: string; until?: string };

export function constancia(entries: string[], today: string, pauses: Pause[] = [], schedule?: number[]) {
  const dates = new Set(entries.filter(d => d <= today && /^[1-9]\d{3}-\d{2}-\d{2}$/.test(d) && addDaysIso(d, 0) === d));
  let first = today;
  for (const date of dates) if (date < first) first = date;
  let days = 0;
  let cursor = today;
  // O dia em curso ainda pode ser concluído. A retomada encerra a pausa antes desse dia.
  while (dates.size && cursor >= first) {
    if (dates.delete(cursor)) {
      days++;
    } else if (cursor !== today && (!schedule?.length || schedule.includes(weekdayOf(cursor)))
        && !pauses.some(p => p.from <= cursor && (!p.until || cursor < p.until))) {
      break;
    }
    cursor = addDaysIso(cursor, -1);
  }
  const stage = milestones.filter(m => m <= days).length - 1;
  return { days, stage, next: milestones[stage + 1] };
}
