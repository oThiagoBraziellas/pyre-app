/** Treino intervalado pelo relógio real: vale mesmo se a tela dormir. */
export interface Intervals { work: number; rest: number; rounds: number }
export const intervalTotal = (p: Intervals) => p.rounds * (p.work + p.rest) - p.rest;
export function intervalAt(p: Intervals, elapsedSec: number) {
  const total = intervalTotal(p); const e = Math.max(0, elapsedSec);
  if (e >= total) return { phase: 'fim' as const, round: p.rounds, left: 0, value: 1 };
  const cycle = p.work + p.rest; const round = Math.floor(e / cycle); const inside = e - round * cycle;
  const working = inside < p.work;
  return { phase: working ? 'forca' as const : 'descanso' as const, round: round + 1, left: Math.ceil(working ? p.work - inside : cycle - inside), value: working ? inside / p.work : (inside - p.work) / p.rest };
}
