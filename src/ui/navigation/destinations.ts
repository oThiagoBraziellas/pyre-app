import type { IconName } from '../components';
import type { Settings } from '@/state/models';

export const destinations = [
  { key: 'hoje', title: 'Hoje', icon: 'sunny-outline' },
  { key: 'agenda', title: 'Agenda', icon: 'calendar-outline' },
  { key: 'treino', title: 'Treino', icon: 'barbell-outline' },
  { key: 'dieta', title: 'Alimentação', icon: 'restaurant-outline' },
  { key: 'mais', title: 'Mais', icon: 'grid-outline' },
] as const satisfies readonly { key: string; title: string; icon: IconName }[];

export function visibleDestinations(modules?: Settings['modules']) {
  return destinations.filter(({ key }) => key === 'hoje' || key === 'mais' || modules?.[key] !== false);
}

export function section(route: string) {
  return ['performance', 'planejamento', 'evolucao', 'estudos', 'sono', 'progresso'].includes(route) ? 'mais' : route;
}
