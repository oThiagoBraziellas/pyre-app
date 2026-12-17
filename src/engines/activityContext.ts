import type { Block } from './types';
import { nowBlock } from './nowBlock';

export const activityGroups = {
  Esportes: ['Musculação', 'Corrida', 'Ciclismo', 'Natação', 'Futebol', 'Boxe', 'Yoga', 'Caminhada'],
  Estudos: ['Leitura', 'Revisão', 'Simulado', 'Programação', 'Videoaula', 'Redação', 'Idiomas', 'Pesquisa'],
  Reuniões: ['Reunião individual', 'Reunião diária', 'Apresentação', 'Presencial', 'Entrevista', 'Planejamento', 'Oficina', 'Retrospectiva'],
  Rotina: ['Almoço', 'Hidratação', 'Sono', 'Foco', 'Compras', 'Pausa', 'Viagem', 'Projeto'],
} as const;

export type Activity = typeof activityGroups[keyof typeof activityGroups][number];

const normalize = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const titles = Object.values(activityGroups).flat().map(name => ({ name, term: normalize(name) }));

export function activityFor(block: Block, strengthTraining = false): Activity | undefined {
  if (block.kind === 'sono') return 'Sono';
  if (block.kind === 'leitura') return 'Leitura';
  if (block.kind === 'revisao') return 'Revisão';
  const title = normalize(block.title);
  if (block.kind === 'treino') {
    const sport = activityGroups.Esportes.find(name => (' ' + title + ' ').includes(' ' + normalize(name) + ' '));
    return sport ?? (strengthTraining ? 'Musculação' : undefined);
  }
  if (block.kind === 'refeicao') return title === 'almoco' ? 'Almoço' : undefined;
  if (block.kind === 'evento') {
    if (/^(daily|reuniao diaria)\b/.test(title)) return 'Reunião diária';
    if (/^(1 1|1 on 1)\b/.test(title)) return 'Reunião individual';
    if (/^workshop\b/.test(title)) return 'Oficina';
  }
  const match = titles.find(({ term }) => title === term || title.startsWith(term + ' '));
  return match?.name ?? (block.kind === 'estudo' ? 'Foco' : undefined);
}

export function widgetPreview(blocks: Block[], minute: number, selection?: Activity, strengthTraining = false) {
  const candidates = selection ? blocks.filter(block => activityFor(block, strengthTraining) === selection) : blocks;
  const next = nowBlock(candidates, minute, selection ? 1440 : 120);
  return { ...next, activity: selection ?? (next.block ? activityFor(next.block, strengthTraining) : undefined) };
}
