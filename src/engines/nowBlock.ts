/**
 * Bloco Agora. Ignora feitos e pulados. 'agora' = bloco que contém o minuto atual
 * (em andamento primeiro, depois maior prioridade, depois início). 'proximo' = o próximo
 * a começar em até `lookaheadMin`. Senão 'livre' sem bloco.
 */
import type { Block, NowBlock } from './types';

export function nowBlock(blocks: Block[], nowMin: number, lookaheadMin = 60): NowBlock {
  const live = blocks.filter((b) => b.status !== 'feito' && b.status !== 'pulado');
  const current = live
    .filter((b) => b.start <= nowMin && nowMin < b.start + b.durationMin)
    .sort((a, b) => Number(b.status === 'em_andamento') - Number(a.status === 'em_andamento') || b.priority - a.priority || a.start - b.start || a.id.localeCompare(b.id));
  if (current.length) return { block: current[0], state: 'agora' };
  const next = live
    .filter((b) => b.start > nowMin && b.start - nowMin <= lookaheadMin)
    .sort((a, b) => a.start - b.start || b.priority - a.priority || a.id.localeCompare(b.id));
  if (next.length) return { block: next[0], state: 'proximo', startsInMin: next[0].start - nowMin };
  return { block: null, state: 'livre' };
}
