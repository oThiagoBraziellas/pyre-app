import type { Block } from './types';

export function daily(blocks: Block[], sleep?: number, goal?: number) {
  const factors: { label: string; ratio: number }[] = [];
  const planned = blocks.filter(b => b.status !== 'pulado');
  const done = planned.filter(b => b.status === 'feito').length;
  if (planned.length) factors.push({ label: `${done} de ${planned.length} atividades concluídas`, ratio: done / planned.length });
  if (sleep && sleep > 0 && goal && goal > 0 && Number.isFinite(sleep + goal)) {
    factors.push({ label: `${sleep} de ${goal} min de sono`, ratio: Math.min(1, sleep / goal) });
  }
  return { factors, score: factors.length ? Math.round(100 * factors.reduce((s, f) => s + f.ratio, 0) / factors.length) : null };
}

export function streak(days: string[], date: string, previous: (date: string) => string) {
  const set = new Set(days);
  let cursor = set.has(date) ? date : previous(date);
  let count = 0;
  while (set.delete(cursor)) { count++; cursor = previous(cursor); }
  return count;
}
