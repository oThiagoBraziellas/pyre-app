/**
 * Replanejamento determinístico do que sobrou do dia.
 * 1. Ficam onde estão: blocos fixos, feitos, em andamento e pulados (pulados não ocupam espaço).
 * 2. Pendentes que começam em ≥ agora e não colidem com o que já está ocupado (fixos, feitos,
 *    em andamento, trabalho e pendentes mantidos antes, por ordem de início) ficam.
 * 3. Os demais pendentes são realocados por prioridade desc, depois início original, depois id,
 *    no espaço livre mais perto do original, ou no primeiro ≥ agora se o horário já passou (5 em 5 min), com `bufferMin` de folga entre
 *    blocos, dentro de [acordar, deitar). Treino tenta primeiro a janela de treino.
 * 4. O que não cabe vai para `overflow` e permanece com o horário original na lista.
 * `moves` só lista blocos cujo início mudou. `blocks` sai ordenado por início e id.
 */
import type { Block, Interval, ProtectedWindows, ReplanMove, ReplanResult } from './types';
import { freeWindows } from './freeWindows';

const overlaps = (a: Interval, b: Interval) => a.start < b.end && b.start < a.end;
const iv = (b: Block): Interval => ({ start: b.start, end: b.start + b.durationMin });
const ceil5 = (n: number) => Math.ceil(n / 5) * 5;

function place(dur: number, free: Interval[], from: number, within?: Interval): number | null {
  for (const f of free) {
    const lo = within ? Math.max(f.start, within.start) : f.start;
    const hi = within ? Math.min(f.end, within.end) : f.end;
    const s = ceil5(Math.max(lo, from));
    if (s + dur <= hi) return s;
  }
  return null;
}

/** Quem ainda está no futuro vai para o lugar livre mais perto do horário original. */
const near = (dur: number, free: Interval[], want: number): number | null =>
  free.map((f) => { const s = ceil5(Math.max(f.start, Math.min(want, f.end - dur))); return s + dur <= f.end ? s : ceil5(f.start) + dur <= f.end ? ceil5(f.start) : null; })
    .filter((s) => s !== null).sort((a, b) => Math.abs(a - want) - Math.abs(b - want) || a - b)[0] ?? null;

export function replan(blocks: Block[], windows: ProtectedWindows, nowMin: number, bufferMin = 10): ReplanResult {
  const occupied: Interval[] = [windows.work ?? []].flat();
  const result = new Map<string, Block>();
  const pending: Block[] = [];
  for (const b of blocks) {
    if (b.status === 'pendente' && !b.fixed) pending.push(b);
    else {
      result.set(b.id, b);
      if (b.status !== 'pulado') occupied.push(iv(b));
    }
  }
  const byStart = [...pending].sort((a, b) => a.start - b.start || b.priority - a.priority || a.id.localeCompare(b.id));
  const toMove: Block[] = [];
  for (const b of byStart) {
    if (b.start >= nowMin && !occupied.some((o) => overlaps(o, iv(b)))) {
      occupied.push(iv(b));
      result.set(b.id, b);
    } else toMove.push(b);
  }
  toMove.sort((a, b) => b.priority - a.priority || a.start - b.start || a.id.localeCompare(b.id));
  const moves: ReplanMove[] = [];
  const overflow: { blockId: string; title: string }[] = [];
  for (const b of toMove) {
    const padded = occupied.map((o) => ({ start: o.start - bufferMin, end: o.end + bufferMin }));
    const free = freeWindows({ ...windows, work: undefined }, padded, nowMin);
    let s: number | null = null;
    if (b.kind === 'treino' && windows.training) s = place(b.durationMin, free, nowMin, windows.training);
    if (s === null) s = b.start >= nowMin ? near(b.durationMin, free, b.start) : place(b.durationMin, free, nowMin);
    if (s === null) {
      overflow.push({ blockId: b.id, title: b.title });
      result.set(b.id, b);
      continue;
    }
    const nb = { ...b, start: s };
    occupied.push(iv(nb));
    result.set(b.id, nb);
    if (s !== b.start) moves.push({ blockId: b.id, title: b.title, before: b.start, after: s });
  }
  const out = blocks.map((b) => result.get(b.id)!).sort((a, b) => a.start - b.start || a.id.localeCompare(b.id));
  return { moves, overflow, blocks: out };
}
