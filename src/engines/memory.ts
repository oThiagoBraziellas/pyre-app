/**
 * Revisão espaçada com FSRS (ts-fsrs). Guarda só números e epoch ms, para ir ao SQLite e à nuvem.
 * Cartões antigos (SM-2) são convertidos na leitura: estabilidade = intervalo; dificuldade vem da facilidade.
 */
import { createEmptyCard, fsrs, type Card as FsrsCard, type Grade } from 'ts-fsrs';
import type { Sm2Card } from './types';

export interface Memory {
  due: number; stability: number; difficulty: number; scheduledDays: number;
  step: number; reps: number; lapses: number; state: number; last?: number;
}
export type ReviewGrade = 0 | 1 | 2 | 3; // Errei, Difícil, Bom, Fácil
export interface HasMemory { memory?: Memory; sm2?: Sm2Card }

const DAY = 86400000;
const scheduler = fsrs({ request_retention: 0.9, enable_fuzz: false });

const pack = (c: FsrsCard): Memory => ({
  due: c.due.getTime(), stability: c.stability, difficulty: c.difficulty, scheduledDays: c.scheduled_days,
  step: c.learning_steps, reps: c.reps, lapses: c.lapses, state: c.state,
  ...(c.last_review && { last: new Date(c.last_review).getTime() }),
});
const unpack = (m: Memory): FsrsCard => ({
  due: new Date(m.due), stability: m.stability, difficulty: m.difficulty, scheduled_days: m.scheduledDays,
  learning_steps: m.step, reps: m.reps, lapses: m.lapses, state: m.state,
  ...(m.last !== undefined && { last_review: new Date(m.last) }),
} as FsrsCard);

export const newMemory = (now: number): Memory => pack(createEmptyCard(new Date(now)));

export function fromSm2(c: Sm2Card): Memory {
  if (c.reps === 0 || c.intervalDays <= 0) return newMemory(c.dueAt);
  return {
    due: c.dueAt, stability: c.intervalDays, difficulty: Math.min(10, Math.max(1, 5 + (2.5 - c.ease) * 4.2)),
    scheduledDays: c.intervalDays, step: 0, reps: c.reps, lapses: 0, state: 2, last: c.dueAt - c.intervalDays * DAY,
  };
}
export const memoryOf = (c: HasMemory): Memory => c.memory ?? (c.sm2 ? fromSm2(c.sm2) : newMemory(0));
export const isDue = (c: HasMemory, now: number) => memoryOf(c).due <= now;

export const review = (m: Memory, grade: ReviewGrade, now: number): Memory =>
  pack(scheduler.next(unpack(m), new Date(now), (grade + 1) as Grade).card);

export function waitLabel(ms: number): string {
  const min = Math.max(1, Math.round(ms / 60000));
  if (min < 60) return `${min} min`;
  if (min < 1440) return `${Math.round(min / 60)} h`;
  const d = Math.round(min / 1440);
  if (d < 30) return `${d} d`;
  if (d < 365) return `${Math.round(d / 30)} ${Math.round(d / 30) === 1 ? 'mês' : 'meses'}`;
  return `${Math.round(d / 365)} ${Math.round(d / 365) === 1 ? 'ano' : 'anos'}`;
}
export const preview = (m: Memory, now: number) =>
  ([0, 1, 2, 3] as const).map((g) => waitLabel(review(m, g, now).due - now));
