import type { PlannedMeal } from '../state/models';
import { nutrientsOf } from './dietSwap';
import type { Nutrients } from './types';

const axes = ['kcal','proteinG','carbsG','fatG'] as const;
// Compara as opções já filtradas, sem alterar metas, porções ou horários.
// No máximo quatro refeições e seis opções por horário.
export function balanceMeals(plan: PlannedMeal[], target: Nutrients) {
  if (plan.length !== 4 || axes.some(k => !Number.isFinite(target[k]) || target[k] <= 0)) return plan;
  const choices = plan.map(m => [m.option,...m.alternatives.slice(0,5)]);
  const score = (indices:number[]) => {
    const n = nutrientsOf(indices.flatMap((j,i) => choices[i][j].items));
    return axes.reduce((sum,k)=>sum + ((n[k]-target[k])/target[k])**2,0);
  };
  const indices = plan.map(()=>0);
  let best = indices.slice(), loss = score(best);
  const visit = (i:number) => {
    if (i === choices.length) {
      const candidate = score(indices);
      if (candidate + 1e-9 < loss) { best = indices.slice(); loss = candidate; }
      return;
    }
    choices[i].forEach((_,j)=>{ indices[i] = j; visit(i+1); });
  };
  visit(0);
  return plan.map((m,i) => best[i] === 0 ? m : {
    ...m, option:choices[i][best[i]], alternatives:[m.option,...m.alternatives].filter((_,j)=>j!==best[i]),
  });
}
