import { getState } from './store';
import type { MealLog } from './models';

export function recordMeal(meal: MealLog) {
  const s = getState();
  const previous = s.data.meals[meal.id];
  const plan = s.data.blocks[meal.date];
  const block = meal.mealId && plan?.blocks.find(b => b.id === 'meal-' + meal.mealId);
  s.put('meals', meal);
  if (block && block.status !== 'feito') {
    s.put('blocks', { ...plan, blocks: plan.blocks.map(b => b.id === block.id ? { ...b, status: 'feito' } : b) });
  }
  s.showToast(previous ? 'Refeição atualizada.' : 'Refeição registrada.', () => {
    const state = getState();
    if (previous) state.put('meals', previous);
    else state.remove('meals', meal.id);
    const current = state.data.blocks[meal.date];
    if (block && block.status !== 'feito' && current) {
      state.put('blocks', { ...current, blocks: current.blocks.map(b => b.id === block.id && b.status === 'feito' ? { ...b, status: block.status } : b) });
    }
  });
}
