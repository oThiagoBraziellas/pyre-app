/**
 * Progressão dupla: primeiro sobem as repetições até o topo da faixa, depois a menor carga possível.
 * O alvo da ficha é o topo; a faixa começa 2 repetições abaixo. Volta de pausa (> 14 dias) alivia 10%.
 * Volume semanal: série direta vale 1, indireta 0,5; referência de 10 por músculo (ACSM 2026).
 */
export type Effort = 'facil' | 'ok' | 'dificil';
export interface DoneSet { weightKg: number; reps: number; effort?: Effort }
export interface Suggestion { weightKg: number; reps: number; reason: string }

const DAYS_OFF = 14;
export const loadStep = (kg: number) => (kg < 10 ? 1 : kg < 20 ? 2 : 2.5);
const half = (n: number) => Math.round(n * 2) / 2;

export function suggestLoad(history: DoneSet[][], targetReps: number, daysSince: number): Suggestion | null {
  const last = history[history.length - 1];
  if (!last?.length) return null;
  const low = Math.max(1, targetReps - 2);
  const kg = Math.max(...last.map((s) => s.weightKg));
  const top = last.filter((s) => s.weightKg === kg);
  const reps = Math.min(...top.map((s) => s.reps));
  const hard = last.some((s) => s.effort === 'dificil');
  if (kg === 0) {
    if (reps >= targetReps && !hard) return { weightKg: 0, reps: reps + 1, reason: 'Você fechou o alvo. Mais uma repetição.' };
    return { weightKg: 0, reps: targetReps, reason: 'Mantém até fechar todas as repetições.' };
  }
  if (daysSince > DAYS_OFF) return { weightKg: half(kg * 0.9), reps: targetReps, reason: `${daysSince} dias sem este exercício. Volta 10% mais leve.` };
  if (reps >= targetReps && !hard) return { weightKg: half(kg + loadStep(kg)), reps: low, reason: `Fechou ${targetReps} repetições com ${kg.toLocaleString('pt-BR')} kg. Sobe a carga.` };
  const before = history[history.length - 2];
  const failed = (sets?: DoneSet[]) => !!sets?.length && Math.min(...sets.map((s) => s.reps)) < low;
  if (failed(last) && failed(before)) return { weightKg: half(kg * 0.95), reps: targetReps, reason: 'Duas vezes abaixo da faixa. Alivia 5%.' };
  return { weightKg: kg, reps: Math.min(targetReps, Math.max(low, reps + 1)), reason: hard ? 'Última vez foi difícil. Mantém a carga.' : 'Mesma carga, uma repetição a mais.' };
}

/** Depois de uma série, o esforço informado ajusta a próxima. Nada muda sem a pessoa aceitar. */
export function nextSet(done: DoneSet, next: DoneSet): Suggestion | null {
  if (!done.effort || done.effort === 'ok' || !done.weightKg || next.weightKg !== done.weightKg) return null;
  const up = done.effort === 'facil';
  const kg = half(done.weightKg + loadStep(done.weightKg) * (up ? 1 : -1));
  return kg > 0 ? { weightKg: kg, reps: next.reps, reason: up ? 'A última foi fácil. Sobe um pouco nas próximas.' : 'A última foi difícil. Alivia para manter as repetições.' } : null;
}

const INDIRECT: Record<string, string[]> = {
  Peito: ['Tríceps', 'Ombro'], Ombro: ['Tríceps'], Costas: ['Bíceps'], Quadríceps: ['Glúteos'], Posterior: ['Glúteos'],
};
export const WEEKLY_SETS = 10;
export function weeklyVolume(sets: { muscle: string; compound: boolean }[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const s of sets) {
    out[s.muscle] = (out[s.muscle] ?? 0) + 1;
    if (s.compound) for (const m of INDIRECT[s.muscle] ?? []) out[m] = (out[m] ?? 0) + 0.5;
  }
  return out;
}
