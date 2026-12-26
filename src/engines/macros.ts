import type { ActivityLevel, Body, Goal, MacroTargets } from './types';
import { bmr } from './bmr';
import { tdee } from './tdee';

export const GOAL_KCAL_ADJ: Record<Goal, number> = { hipertrofia: 0.1, perda: -0.2, manutencao: 0, performance: 0.05 };

/**
 * Metas diárias. kcal = GET × (1 + ajuste da meta). Proteína 1,6 g/kg, onde o ganho de massa se estabiliza (2,0 na perda, para preservar músculo),
 * gordura 0,9 g/kg, carboidrato = kcal restantes / 4 (mín. 0). Água 35 ml/kg em passos de 50 ml.
 */
export function macroTargets(body: Body, level: ActivityLevel, goal: Goal): MacroTargets {
  const kcal = Math.round(tdee(bmr(body), level) * (1 + GOAL_KCAL_ADJ[goal]));
  const proteinG = Math.round(body.weightKg * (goal === 'perda' ? 2.0 : 1.6));
  const fatG = Math.round(body.weightKg * 0.9);
  const carbsG = Math.max(0, Math.round((kcal - proteinG * 4 - fatG * 9) / 4));
  const waterMl = Math.round((body.weightKg * 35) / 50) * 50;
  return { kcal, proteinG, carbsG, fatG, waterMl };
}
