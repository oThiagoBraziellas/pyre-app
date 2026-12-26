import type { ModuleKey } from '@/state/models';
import type { IconName } from '../components';

// Treino é o centro; os outros módulos são registros rápidos em volta dele.
export const destinations = [
  { key: 'hoje', title: 'Hoje', icon: 'today-outline' },
  { key: 'treino', title: 'Treino', icon: 'barbell-outline', module: 'treino' },
  { key: 'dieta', title: 'Comida', icon: 'restaurant-outline', module: 'dieta' },
  { key: 'estudos', title: 'Estudos', icon: 'book-outline', module: 'estudos' },
  { key: 'evolucao', title: 'Evolução', icon: 'stats-chart-outline' },
] as const satisfies readonly { key: string; title: string; icon: IconName; module?: ModuleKey }[];

export const visible = (modules?: Record<ModuleKey, boolean>) =>
  destinations.filter((d) => !('module' in d) || !modules || modules[d.module]);

export function section(route: string) {
  if (['agenda', 'planejamento'].includes(route)) return 'hoje';
  if (route === 'corrida') return 'treino';
  return ['progresso', 'sono'].includes(route) ? 'evolucao' : route;
}
