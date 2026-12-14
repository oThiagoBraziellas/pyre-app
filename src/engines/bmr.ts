import type { Body } from './types';

/** Taxa metabólica basal (Mifflin-St Jeor), kcal/dia arredondado. */
export function bmr(body: Body): number {
  const base = 10 * body.weightKg + 6.25 * body.heightCm - 5 * body.ageYears;
  return Math.round(base + (body.sex === 'M' ? 5 : -161));
}
