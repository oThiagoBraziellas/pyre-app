import type { ModuleKey } from '@/state/models';
import type { IconName } from '../components';

// A casinha é das pessoas; cada módulo tem a sua aba e o Perfil guarda o que é só meu.
export const destinations = [
  { key: 'inicio', title: 'Início', icon: 'home-outline' },
  { key: 'treino', title: 'Treino', icon: 'barbell-outline', module: 'treino' },
  { key: 'dieta', title: 'Comida', icon: 'restaurant-outline', module: 'dieta' },
  { key: 'comunidade', title: 'Comunidade', icon: 'people-outline' },
  { key: 'sono', title: 'Sono', icon: 'moon-outline', module: 'sono' },
  { key: 'estudos', title: 'Estudos', icon: 'book-outline', module: 'estudos' },
  { key: 'perfil', title: 'Perfil', icon: 'person-outline' },
] as const satisfies readonly { key: string; title: string; icon: IconName; module?: ModuleKey }[];

export const visible = (modules?: Record<ModuleKey, boolean>) =>
  destinations.filter((d) => !('module' in d) || !modules || modules[d.module]);

const PARENT: Record<string, string> = {
  hoje: 'inicio', agenda: 'inicio', planejamento: 'inicio', avisos: 'inicio', conversas: 'inicio', conversa: 'inicio', assistente: 'inicio',
  publicar: 'comunidade', post: 'comunidade', pessoa: 'comunidade', clube: 'comunidade',
  corrida: 'treino', evolucao: 'perfil', progresso: 'perfil', medidas: 'perfil', conta: 'perfil',
};
export const section = (route: string) => PARENT[route] ?? route;
