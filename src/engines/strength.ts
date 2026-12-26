import type { SetLog } from './types';

const half = (n: number, step = 2.5) => Math.round(n / step) * step;

/** Estimativa de uma repetição máxima (Epley). Acima de 12 repetições a conta perde precisão e não é usada. */
export const oneRepMax = (kg: number, reps: number): number | null =>
  kg <= 0 || reps < 1 || reps > 12 ? null : reps === 1 ? kg : Math.round(kg * (1 + reps / 30) * 2) / 2;

export const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
/** Anilhas de cada lado da barra. `missing` é o que não dá para montar. */
export function platesPerSide(total: number, bar = 20, stock = PLATES) {
  let left = (total - bar) / 2; const plates: number[] = [];
  if (left < 0) return { plates, missing: 0, onlyBar: true };
  for (const p of stock) while (left >= p - 1e-9) { plates.push(p); left -= p; }
  return { plates, missing: Math.round(left * 200) / 100, onlyBar: !plates.length };
}

/** Aquecimento progressivo até a carga de trabalho. Carga leve não precisa. */
export function warmup(kg: number): { weightKg: number; reps: number }[] {
  if (kg < 20) return [];
  const steps: [number, number][] = kg < 40 ? [[0.5, 8]] : [[0.5, 8], [0.7, 5], [0.85, 2]];
  return steps.map(([k, reps]) => ({ weightKg: half(kg * k), reps }));
}

export interface Worked { muscle: string; sets: number; hoursAgo: number }
/**
 * Quanto cada músculo já descansou, de 0 a 1. É uma referência simples de tempo:
 * um dia, mais 4 h por série, até três dias. Não mede fadiga de verdade.
 */
export function recovery(work: Worked[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const w of work) {
    const need = Math.min(72, 24 + 4 * w.sets);
    const load = Math.min(1, w.sets / 6); // poucas séries cansam pouco
    out[w.muscle] = Math.min(out[w.muscle] ?? 1, 1 - load * (1 - Math.max(0, Math.min(1, w.hoursAgo / need))));
  }
  return out;
}

export interface Best { weightKg: number; reps: number; rm: number | null }
// A estimativa para em 12 repetições; acima disso compara como se fossem 12 e desempata pelas repetições.
const score = (b: Best) => b.weightKg * (1 + Math.min(b.reps, 12) / 30);
const beats = (a: Best, b: Best) => a.weightKg === b.weightKg ? a.reps > b.reps : score(a) > score(b);
/** Melhor série de cada exercício, pela estimativa de força; sem carga, por repetições. */
export function bests(sets: SetLog[]): Record<string, Best> {
  const out: Record<string, Best> = {};
  for (const s of sets) {
    if (!s.done) continue;
    const b: Best = { weightKg: s.weightKg, reps: s.reps, rm: oneRepMax(s.weightKg, Math.min(s.reps, 12)) };
    const cur = out[s.name];
    if (!cur || beats(b, cur)) out[s.name] = b;
  }
  return out;
}
/** Recordes batidos nesta sessão. O primeiro registro de um exercício não conta. */
export function newRecords(session: SetLog[], before: SetLog[]): { name: string; best: Best; previous: Best }[] {
  const now = bests(session); const old = bests(before);
  return Object.entries(now).filter(([name, b]) => {
    const p = old[name];
    return !!p && beats(b, p);
  }).map(([name, best]) => ({ name, best, previous: old[name] }));
}
