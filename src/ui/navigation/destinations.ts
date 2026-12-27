import type { ModuleKey } from '@/state/models';
import type { IconName } from '../components';

type AreaKey = 'treino' | 'dieta' | 'estudos' | 'sono';
interface Destination { key: string; title: string; icon: IconName }
export const AREAS: readonly (Destination & { key: AreaKey })[] = [
  { key: 'treino', title: 'Treino', icon: 'barbell-outline' },
  { key: 'dieta', title: 'Alimentação', icon: 'restaurant-outline' },
  { key: 'estudos', title: 'Estudos', icon: 'book-outline' },
  { key: 'sono', title: 'Sono', icon: 'moon-outline' },
];
const HOJE: Destination = { key: 'hoje', title: 'Hoje', icon: 'today-outline' };
const PERFIL: Destination = { key: 'perfil', title: 'Perfil', icon: 'person-outline' };

export const activeAreas = (modules?: Record<ModuleKey, boolean>) => AREAS.filter((a) => !modules || modules[a.key]);
/** Atalhos da barra: a ordem que a pessoa escolheu, até dois. Área desligada sai sem deixar buraco. */
export function shortcuts(modules?: Record<ModuleKey, boolean>, chosen?: readonly string[]) {
  const on = activeAreas(modules);
  const picked = (chosen ?? []).flatMap((k) => on.filter((a) => a.key === k));
  return (chosen ? picked : on).slice(0, 2);
}
/** Barra do celular: Hoje, até duas áreas, Áreas e Perfil. A ordem só muda quando a pessoa muda. */
export const bar = (modules?: Record<ModuleKey, boolean>, chosen?: readonly string[]): Destination[] =>
  [HOJE, ...shortcuts(modules, chosen), { key: 'areas', title: 'Áreas', icon: 'grid-outline' }, PERFIL];
/** Menu do computador: cabe tudo, então nada fica atrás de Áreas. */
export const rail = (modules?: Record<ModuleKey, boolean>): Destination[] => [
  HOJE, ...activeAreas(modules),
  ...(!modules || modules.agenda ? [{ key: 'agenda', title: 'Agenda', icon: 'calendar-outline' } as const] : []),
  { key: 'planejamento', title: 'Tarefas e hábitos', icon: 'checkbox-outline' },
  { key: 'comunidade', title: 'Comunidade', icon: 'people-outline' },
  { key: 'evolucao', title: 'Evolução', icon: 'stats-chart-outline' },
  { key: 'assistente', title: 'Assistente', icon: 'help-buoy-outline' }, PERFIL,
];

const PARENT: Record<string, string> = {
  inicio: 'hoje', replan: 'hoje', avisos: 'hoje',
  conversas: 'comunidade', conversa: 'comunidade', publicar: 'comunidade', post: 'comunidade', pessoa: 'comunidade', clube: 'comunidade', denuncias: 'comunidade', moderacao: 'comunidade',
  corrida: 'treino', evolucao: 'perfil', progresso: 'perfil', medidas: 'perfil', conta: 'perfil', configuracoes: 'perfil', notificacoes: 'perfil', conexoes: 'perfil', widget: 'perfil', cerebro: 'perfil', 'editar-perfil': 'perfil', 'perfil-social': 'perfil',
};
/** Aba marcada para uma rota. O que não está na barra fica sob Áreas. */
export const section = (route: string, keys: readonly string[]) => {
  if (keys.includes(route)) return route;
  const to = PARENT[route] ?? route;
  return keys.includes(to) ? to : 'areas';
};
