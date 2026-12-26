/** Sugestões do dia: contas simples, sem inventar dado que a pessoa não registrou. */
import { nutrientsOf } from './dietSwap';
import type { MealOption } from './types';

/** Até duas receitas que cabem no que falta hoje, das que mais ajudam a fechar a proteína. */
export function closeDay<T extends MealOption>(recipes: T[], left: { kcal: number; proteinG: number }, count = 2): T[] {
  if (left.kcal < 100 || left.proteinG < 10) return [];
  return recipes.map((r) => ({ r, n: nutrientsOf(r.items) }))
    .filter(({ n }) => n.kcal <= left.kcal && n.proteinG >= 10)
    .sort((a, b) => Math.min(b.n.proteinG, left.proteinG) - Math.min(a.n.proteinG, left.proteinG) || a.n.kcal - b.n.kcal)
    .slice(0, count).map(({ r }) => r);
}

/** Minutos que faltaram para a meta nas noites registradas. Noite sem registro não conta como dívida. */
export const sleepDebt = (nights: number[], goalMin: number) => nights.filter((m) => m > 0).reduce((sum, m) => sum + Math.max(0, goalMin - m), 0);

/** Hora de deitar para cumprir a meta quando amanhã começa mais cedo que o normal. `null` se a rotina já serve. */
export function earlierBed(o: { firstMin: number | null; bedMin: number; wakeMin: number; goalMin: number; readyMin?: number }): { bed: number; wake: number } | null {
  if (o.firstMin === null) return null;
  const wake = o.firstMin - (o.readyMin ?? 60);
  if (wake < 0 || wake >= o.wakeMin) return null;
  return { wake, bed: (wake - o.goalMin + 1440) % 1440 };
}
