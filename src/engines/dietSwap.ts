import type { FoodPortion, MealOption, Nutrients, SwapOption } from './types';

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Soma por porção (valores TACO por 100 g). kcal inteiro, macros com 1 casa. */
export function nutrientsOf(items: FoodPortion[]): Nutrients {
  let kcal = 0, p = 0, c = 0, f = 0;
  for (const { food, grams } of items) {
    const k = grams / 100;
    kcal += food.kcal * k; p += food.proteinG * k; c += food.carbsG * k; f += food.fatG * k;
  }
  return { kcal: Math.round(kcal), proteinG: r1(p), carbsG: r1(c), fatG: r1(f) };
}

/**
 * Alternativas cuja diferença de kcal para o original é ≤ maxKcalDiff, ordenadas por menor
 * |Δkcal|, depois maior proteína, depois id. `delta` = alternativa − original.
 */
export function swapOptions(original: MealOption, candidates: MealOption[], maxKcalDiff = 60, limit = 3): SwapOption[] {
  const base = nutrientsOf(original.items);
  return candidates
    .filter((c) => c.id !== original.id)
    .map((option) => {
      const totals = nutrientsOf(option.items);
      const delta: Nutrients = {
        kcal: totals.kcal - base.kcal, proteinG: r1(totals.proteinG - base.proteinG),
        carbsG: r1(totals.carbsG - base.carbsG), fatG: r1(totals.fatG - base.fatG),
      };
      return { option, totals, delta };
    })
    .filter((s) => Math.abs(s.delta.kcal) <= maxKcalDiff)
    .sort((a, b) => Math.abs(a.delta.kcal) - Math.abs(b.delta.kcal) || b.totals.proteinG - a.totals.proteinG || a.option.id.localeCompare(b.option.id))
    .slice(0, limit);
}
