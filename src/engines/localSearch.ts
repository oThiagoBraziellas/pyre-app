/**
 * Busca local. Normaliza (minúsculas, sem acento, espaços simples). Cada token da consulta
 * precisa ser prefixo de algum token do título ou subtítulo. Grupos na ordem fixa
 * treino, alimento, estudo, evento; vazios são omitidos. Dentro do grupo: primeiro quem casa
 * tudo no título, depois quem tem o título começando pela consulta, depois a ordem de entrada.
 */
import type { SearchDoc, SearchGroup, SearchKind } from './types';

export const GROUP_ORDER: SearchKind[] = ['treino', 'alimento', 'estudo', 'evento'];

export function normalize(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

export function tokens(s: string): string[] {
  return normalize(s).split(/[^a-z0-9]+/).filter(Boolean);
}

const allPrefixed = (q: string[], t: string[]) => q.every((qt) => t.some((tt) => tt.startsWith(qt)));

export function search(docs: SearchDoc[], query: string, limitPerGroup = 5): SearchGroup[] {
  const q = tokens(query);
  if (!q.length) return [];
  const nq = q.join(' ');
  const hits = docs
    .map((d, i) => {
      const title = tokens(d.title);
      const all = [...title, ...tokens(d.subtitle ?? '')];
      if (!allPrefixed(q, all)) return null;
      const rank = (allPrefixed(q, title) ? 0 : 2) + (title.join(' ').startsWith(nq) ? 0 : 1);
      return { d, i, rank };
    })
    .filter((h): h is { d: SearchDoc; i: number; rank: number } => h !== null)
    .sort((a, b) => a.rank - b.rank || a.i - b.i);
  return GROUP_ORDER.map((kind) => ({ kind, items: hits.filter((h) => h.d.kind === kind).slice(0, limitPerGroup).map((h) => h.d) }))
    .filter((g) => g.items.length > 0);
}
