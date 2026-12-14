/**
 * Intervalos livres do dia dentro de [max(from, acordar), deitar). Se deitar ≤ acordar
 * (dorme depois da meia-noite), o limite é 24:00. Subtrai os intervalos fixos e a janela
 * de trabalho/aula. A janela de treino não é subtraída: é onde o treino deve entrar.
 */
import type { Interval, ProtectedWindows } from './types';

export function dayBounds(w: ProtectedWindows): Interval {
  return { start: w.wakeMin, end: w.bedtimeMin > w.wakeMin ? w.bedtimeMin : 1440 };
}

export function subtract(range: Interval, busy: Interval[]): Interval[] {
  const sorted = busy.filter((b) => b.end > b.start).sort((a, b) => a.start - b.start || a.end - b.end);
  const out: Interval[] = [];
  let cur = range.start;
  for (const b of sorted) {
    if (b.end <= cur) continue;
    if (b.start >= range.end) break;
    if (b.start > cur) out.push({ start: cur, end: Math.min(b.start, range.end) });
    cur = Math.max(cur, b.end);
    if (cur >= range.end) break;
  }
  if (cur < range.end) out.push({ start: cur, end: range.end });
  return out;
}

export function freeWindows(windows: ProtectedWindows, fixed: Interval[], fromMin: number): Interval[] {
  const day = dayBounds(windows);
  const start = Math.max(fromMin, day.start);
  if (start >= day.end) return [];
  const busy = windows.work ? [...fixed, windows.work] : fixed;
  return subtract({ start, end: day.end }, busy);
}
