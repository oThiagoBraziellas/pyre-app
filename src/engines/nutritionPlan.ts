import type { Goal } from './types';
import { GOAL_KCAL_ADJ, MIN_KCAL } from './macros';

const DAY = 86400000;
const KCAL_PER_KG = 7700;
export interface WeeklyCheck { kcal: number; spentKcal: number; kgPerWeek: number; days: number }

/**
 * Meta de energia a partir do que a pessoa comeu e do que o peso fez, em vez de só pela fórmula.
 * Precisa de 14 dias anotados e de 4 pesagens em 21 dias ou mais: em menos tempo, a água do corpo esconde a tendência.
 * Cada revisão muda no máximo 15% e nunca fica abaixo do gasto em repouso nem de 1.200 kcal.
 */
export function weeklyGoal(weights: { date: string; kg: number }[], intake: { date: string; kcal: number }[], current: number, goal: Goal, restKcal: number): WeeklyCheck | null {
  const food = intake.filter((d) => d.kcal >= 800); // dia pela metade não conta
  if (food.length < 14 || weights.length < 4) return null;
  const pts = weights.map((w) => ({ x: Date.parse(w.date) / DAY, y: w.kg }));
  const xs = pts.map((p) => p.x); if (Math.max(...xs) - Math.min(...xs) < 21) return null;
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length; const my = pts.reduce((a, p) => a + p.y, 0) / pts.length;
  const perDay = pts.reduce((a, p) => a + (p.x - mx) * (p.y - my), 0) / pts.reduce((a, p) => a + (p.x - mx) ** 2, 0);
  const mean = food.reduce((a, d) => a + d.kcal, 0) / food.length;
  const spent = mean - perDay * KCAL_PER_KG;
  const wanted = spent * (1 + GOAL_KCAL_ADJ[goal]);
  const kcal = Math.round(Math.max(restKcal, MIN_KCAL, Math.min(current * 1.15, Math.max(current * 0.85, wanted))) / 10) * 10;
  return { kcal, spentKcal: Math.round(spent / 10) * 10, kgPerWeek: Math.round(perDay * 7 * 100) / 100, days: food.length };
}

/** Índice de massa corporal: faixa da OMS para adultos e, a partir dos 60 anos, a de Lipschitz (22 a 27). */
export function bmi(kg: number, cm: number, age = 0) {
  const value = Math.round((kg / (cm / 100) ** 2) * 10) / 10;
  if (age >= 60) return { value, low: value < 22, range: value < 22 ? 'Abaixo da faixa' : value <= 27 ? 'Na faixa de referência' : 'Acima da faixa' };
  return { value, low: value < 18.5, range: value < 18.5 ? 'Abaixo da faixa' : value < 25 ? 'Na faixa de referência' : value < 30 ? 'Acima da faixa' : 'Bem acima da faixa' };
}

export interface Fast { startedAt: number; endedAt: number | null; goalH: number }
export function fastState(f: Fast, now: number) {
  const ms = Math.max(0, (f.endedAt ?? now) - f.startedAt); const goal = f.goalH * 3600000;
  return { hours: ms / 3600000, value: Math.min(1, ms / goal), done: ms >= goal, leftMs: Math.max(0, goal - ms), endsAt: f.startedAt + goal };
}
