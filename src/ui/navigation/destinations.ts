import type { IconName } from '../components';

export const destinations = [
  { key: 'hoje', title: 'Hoje', icon: 'sunny-outline' },
  { key: 'performance', title: 'Corpo', icon: 'pulse-outline' },
  { key: 'assistente', title: 'Assistente', icon: 'chatbubble-ellipses-outline' },
  { key: 'planejamento', title: 'Planejamento', icon: 'calendar-outline' },
  { key: 'evolucao', title: 'Evolução', icon: 'stats-chart-outline' },
] as const satisfies readonly { key: string; title: string; icon: IconName }[];

export function section(route: string) {
  if (['treino', 'dieta', 'sono'].includes(route)) return 'performance';
  if (['agenda', 'estudos'].includes(route)) return 'planejamento';
  return route === 'progresso' ? 'evolucao' : route;
}
