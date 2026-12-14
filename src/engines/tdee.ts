import type { ActivityLevel } from './types';

export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentario: 1.2, leve: 1.375, moderado: 1.55, alto: 1.725, atleta: 1.9,
};

/** Gasto energético total diário = TMB × fator de atividade, arredondado. */
export function tdee(bmrKcal: number, level: ActivityLevel): number {
  return Math.round(bmrKcal * ACTIVITY_FACTORS[level]);
}
