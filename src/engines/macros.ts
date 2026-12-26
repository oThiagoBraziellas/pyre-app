import type { ActivityLevel, Body, Goal, MacroTargets } from './types';
import { bmr } from './bmr';
import { bmi } from './nutritionPlan';
import { tdee } from './tdee';

export const GOAL_KCAL_ADJ: Record<Goal, number> = { hipertrofia: 0.1, perda: -0.2, manutencao: 0, performance: 0.05 };

/** Abaixo disso a dieta é caso de acompanhamento profissional (NICE NG246). */
export const MIN_KCAL = 1200;
/** Tecido adiposo pede pouca proteína e água: acima de IMC 27,5 a conta por quilo usa o peso desse IMC. Convenção clínica, não medida. */
export const refWeight = (kg: number, cm: number) => Math.min(kg, 27.5 * (cm / 100) ** 2);
/** Quem já está abaixo da faixa de peso não recebe corte de calorias. */
export const safeGoal = (goal: Goal, b: Pick<Body, 'weightKg' | 'heightCm' | 'ageYears'>): Goal =>
  goal === 'perda' && bmi(b.weightKg, b.heightCm, b.ageYears).low ? 'manutencao' : goal;

/**
 * Metas diárias. kcal = GET × (1 + ajuste da meta); o corte nunca passa do gasto em repouso nem de 1.200 kcal. Proteína 1,6 g/kg, onde o ganho de massa se estabiliza (2,0 na perda, para preservar músculo),
 * gordura 0,9 g/kg, carboidrato = kcal restantes / 4 (mín. 0). Água 35 ml/kg em passos de 50 ml.
 */
export function macroTargets(body: Body, level: ActivityLevel, goal: Goal): MacroTargets {
  const rest = bmr(body); const spent = tdee(rest, level); const aim = safeGoal(goal, body);
  const kcal = Math.max(Math.round(spent * (1 + GOAL_KCAL_ADJ[aim])), Math.min(spent, Math.max(rest, MIN_KCAL)));
  const kg = refWeight(body.weightKg, body.heightCm);
  const proteinG = Math.round(kg * (aim === 'perda' ? 2.0 : 1.6));
  const fatG = Math.round(kg * 0.9);
  const carbsG = Math.max(0, Math.round((kcal - proteinG * 4 - fatG * 9) / 4));
  const waterMl = Math.round((kg * 35) / 50) * 50;
  return { kcal, proteinG, carbsG, fatG, waterMl };
}
