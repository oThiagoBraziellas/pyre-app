// Mudar o treino enquanto ele acontece. Série feita nunca some: o que muda é só o que falta.
import type { SetLog } from './types';

type Row = SetLog & { setIndex: number; restSec: number; pair?: string };
interface Edit<R> { sets: R[]; current: string }
export interface NewExercise { id: string; name: string; weightKg: number; reps: number; restSec: number }

/** Exercícios na ordem da sessão. Os combinados andam juntos. */
export function blocksOf(sets: Row[]): string[][] {
  const out: string[][] = []; const seen = new Set<string>();
  for (const r of sets) {
    if (seen.has(r.exerciseId)) continue;
    seen.add(r.exerciseId);
    const mate = r.pair ? out.find((b) => sets.some((x) => x.exerciseId === b[0] && x.pair === r.pair)) : undefined;
    if (mate) mate.push(r.exerciseId); else out.push([r.exerciseId]);
  }
  return out;
}
const open = (sets: Row[], ids: string[]) => ids.find((id) => sets.some((r) => r.exerciseId === id && !r.done));

/** Sobe, desce ou leva para o fim. Quem chega ao lugar do exercício atual passa a ser o atual. */
export function moveExercise<R extends Row>(sets: R[], current: string, id: string, to: -1 | 1 | 'fim'): Edit<R> {
  const blocks = blocksOf(sets);
  const from = blocks.findIndex((b) => b.includes(id)); const here = blocks.findIndex((b) => b.includes(current));
  const at = to === 'fim' ? blocks.length - 1 : from + to;
  if (from < 0 || at < 0 || at >= blocks.length || at === from) return { sets, current };
  const [moved] = blocks.splice(from, 1); blocks.splice(at, 0, moved);
  const takes = (from === here && at > here) || (from > here && at <= here);
  return { sets: blocks.flat().flatMap((x) => sets.filter((r) => r.exerciseId === x)), current: (takes && open(sets, blocks[here])) || current };
}

/** Tira as séries que faltam. As feitas continuam no registro. */
export function removeExercise<R extends Row>(sets: R[], current: string, id: string): Edit<R> {
  const left = sets.filter((r) => r.exerciseId !== id || r.done);
  if (!left.length) return { sets, current };
  if (current !== id) return { sets: left, current };
  const order = blocksOf(sets).flat(); const i = order.indexOf(id);
  return { sets: left, current: open(left, [...order.slice(i + 1), ...order.slice(0, i)]) ?? (left.some((r) => r.exerciseId === id) ? id : left[0].exerciseId) };
}

/** Desfaz a retirada sem mexer no que foi registrado depois dela. */
export function restoreExercise<R extends Row>(sets: R[], removed: R[], before: string[]): R[] {
  const has = new Set(sets.map((r) => `${r.exerciseId}|${r.setIndex}`));
  const back = removed.filter((r) => !has.has(`${r.exerciseId}|${r.setIndex}`));
  const next = before.slice(before.indexOf(removed[0]?.exerciseId) + 1).find((id) => sets.some((r) => r.exerciseId === id));
  const i = next ? sets.findIndex((r) => r.exerciseId === next) : sets.length;
  return [...sets.slice(0, i), ...back, ...sets.slice(i)];
}

/** Troca o que falta de um exercício por outro. */
export function replaceExercise<R extends Row>(sets: R[], current: string, id: string, e: NewExercise): Edit<R> {
  let n = 0;
  return { current: current === id ? e.id : current, sets: sets.map((r) => r.exerciseId === id && !r.done
    ? { ...r, exerciseId: e.id, name: e.name, weightKg: e.weightKg, reps: e.reps, restSec: e.restSec, effort: undefined, setIndex: n++ } : r) };
}

/** Entra logo depois do exercício atual, sem separar os combinados. */
export function insertExercise<R extends Row>(sets: R[], current: string, e: NewExercise, count = 3): R[] {
  const blocks = blocksOf(sets); const at = blocks.findIndex((b) => b.includes(current));
  const rows = Array.from({ length: count }, (_, k) => ({ exerciseId: e.id, name: e.name, weightKg: e.weightKg, reps: e.reps, restSec: e.restSec, done: false, setIndex: k }) as unknown as R);
  const rowsOf = (list: string[][]) => list.flat().flatMap((id) => sets.filter((r) => r.exerciseId === id));
  return [...rowsOf(blocks.slice(0, at + 1)), ...rows, ...rowsOf(blocks.slice(at + 1))];
}
