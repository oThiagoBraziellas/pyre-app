import type { WeightPoint } from './types';

export const DEFAULT_LOSS_RATE = 0.5; // kg/semana; em corpo leve, no máximo 0,7% do peso
export const DEFAULT_GAIN_RATE = 0.25;

export function rateFor(currentKg: number, targetKg: number, weeklyRateKg?: number): number {
  if (weeklyRateKg !== undefined && weeklyRateKg > 0) return weeklyRateKg;
  return targetKg < currentKg ? Math.min(DEFAULT_LOSS_RATE, currentKg * 0.007) : DEFAULT_GAIN_RATE;
}

/** Semanas inteiras até o alvo no ritmo dado (padrão: perda até 0,5, ganho 0,25 kg/sem). */
export function weeksToTarget(currentKg: number, targetKg: number, weeklyRateKg?: number): number {
  const diff = Math.abs(targetKg - currentKg);
  if (diff < 1e-9) return 0;
  return Math.ceil(diff / rateFor(currentKg, targetKg, weeklyRateKg) - 1e-9);
}

/**
 * Série semanal do peso, semana 0 = atual. Linear no ritmo informado (nunca acima dele),
 * arredondada a 0,1 kg; o último ponto é exatamente o alvo.
 */
export function projectWeight(currentKg: number, targetKg: number, weeklyRateKg?: number): WeightPoint[] {
  const weeks = weeksToTarget(currentKg, targetKg, weeklyRateKg);
  const rate = rateFor(currentKg, targetKg, weeklyRateKg);
  const dir = targetKg < currentKg ? -1 : 1;
  const pts: WeightPoint[] = [];
  for (let w = 0; w <= weeks; w++) {
    const v = currentKg + dir * rate * w;
    pts.push({ week: w, weightKg: w === weeks ? targetKg : Math.round(v * 10) / 10 });
  }
  return pts;
}
