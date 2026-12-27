import { useList, useStore } from './store';
import { compatibleMeals } from './taco';

export function useMealPlan() {
  const avoid = useStore(s => s.data.profile.me?.avoid);
  return compatibleMeals(useList('mealplan'), avoid);
}
