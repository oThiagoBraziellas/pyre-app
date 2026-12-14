/**
 * SM-2 com 4 botões. Notas: 0 Errei, 1 Difícil (q=3), 2 Bom (q=4), 3 Fácil (q=5).
 * Facilidade (clássica): EF' = max(1,3; EF + 0,1 − (5−q)(0,08 + (5−q)·0,02)). Errei: EF − 0,2.
 * Intervalo (I = intervalDays atual):
 * - Errei: reps 0, intervalo 0, volta em 10 min.
 * - Cartão novo (reps 0): Difícil 1d, Bom 1d, Fácil 4d.
 * - Em revisão: Difícil = max(1, round(I × 0,5)); Bom = round(I × EF' × 0,8);
 *   Fácil = round(I × EF' × 1,75). Garante Difícil < Bom < Fácil (+1 dia se empatar).
 * Ex. da tela: I=2, EF=2,5 → Difícil 1d · Bom 4d · Fácil 9d.
 */
import type { Sm2Card, Sm2Grade } from './types';

export const MIN_EASE = 1.3;
export const LAPSE_MIN = 10;
const DAY = 86400000;
const QUALITY: Record<Sm2Grade, number> = { 0: 0, 1: 3, 2: 4, 3: 5 };

const r2 = (n: number) => Math.round(n * 100) / 100;

export function newCard(id: string, nowMs: number): Sm2Card {
  return { id, ease: 2.5, intervalDays: 0, reps: 0, dueAt: nowMs };
}

export function isDue(card: Sm2Card, nowMs: number): boolean {
  return card.dueAt <= nowMs;
}

function nextEase(ease: number, grade: Sm2Grade): number {
  if (grade === 0) return Math.max(MIN_EASE, r2(ease - 0.2));
  const q5 = 5 - QUALITY[grade];
  return Math.max(MIN_EASE, r2(ease + 0.1 - q5 * (0.08 + q5 * 0.02)));
}

function intervals(card: Sm2Card): { 1: number; 2: number; 3: number } {
  if (card.reps === 0 || card.intervalDays <= 0) return { 1: 1, 2: 1, 3: 4 };
  const I = card.intervalDays;
  const hard = Math.max(1, Math.round(I * 0.5));
  const good = Math.max(hard + 1, Math.round(I * nextEase(card.ease, 2) * 0.8));
  const easy = Math.max(good + 1, Math.round(I * nextEase(card.ease, 3) * 1.75));
  return { 1: hard, 2: good, 3: easy };
}

export function reviewCard(card: Sm2Card, grade: Sm2Grade, nowMs: number): Sm2Card {
  const ease = nextEase(card.ease, grade);
  if (grade === 0) return { ...card, ease, intervalDays: 0, reps: 0, dueAt: nowMs + LAPSE_MIN * 60000 };
  const days = intervals(card)[grade];
  return { ...card, ease, intervalDays: days, reps: card.reps + 1, dueAt: nowMs + days * DAY };
}

/** Rótulo curto: '10m', '1d', '4d', '2 meses', '1a'. */
export function intervalLabel(days: number, minutes?: number): string {
  if (minutes !== undefined) return `${minutes}m`;
  if (days < 30) return `${days}d`;
  if (days < 365) {
    const m = Math.round(days / 30);
    return m === 1 ? '1 mês' : `${m} meses`;
  }
  return `${Math.round(days / 365)}a`;
}

export function previewIntervals(card: Sm2Card, _nowMs: number): Record<Sm2Grade, string> {
  const iv = intervals(card);
  return { 0: intervalLabel(0, LAPSE_MIN), 1: intervalLabel(iv[1]), 2: intervalLabel(iv[2]), 3: intervalLabel(iv[3]) };
}
