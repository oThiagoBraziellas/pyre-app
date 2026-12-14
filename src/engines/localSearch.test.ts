import { normalize, search, tokens } from './localSearch';
import type { SearchDoc } from './types';

const docs: SearchDoc[] = [
  { id: 'e1', kind: 'evento', title: 'Reunião de peito', subtitle: 'Escritório' },
  { id: 'f1', kind: 'alimento', title: 'Frango, peito, sem pele, grelhado' },
  { id: 't1', kind: 'treino', title: 'Treino A', subtitle: 'Peito e tríceps' },
  { id: 't2', kind: 'treino', title: 'Peito avançado' },
  { id: 's1', kind: 'estudo', title: 'Anatomia', subtitle: 'Músculos do peitoral' },
  { id: 'f2', kind: 'alimento', title: 'Pêssego' },
];

test('normalize', () => {
  expect(normalize('  Ação   RÁPIDA ')).toBe('acao rapida');
  expect(tokens('Frango, peito')).toEqual(['frango', 'peito']);
});

test('agrupa na ordem fixa e casa por prefixo sem acento', () => {
  const r = search(docs, 'pei');
  expect(r.map((g) => g.kind)).toEqual(['treino', 'alimento', 'estudo', 'evento']);
  expect(r[0].items.map((d) => d.id)).toEqual(['t2', 't1']); // título que começa com a consulta primeiro
  expect(search(docs, 'PÊSS')).toEqual([{ kind: 'alimento', items: [docs[5]] }]);
});

test('vários tokens, limite por grupo, vazio', () => {
  expect(search(docs, 'frango gre')[0].items[0].id).toBe('f1');
  expect(search(docs, 'peito', 1)[0].items).toHaveLength(1);
  expect(search(docs, '   ')).toEqual([]);
  expect(search(docs, 'zzz')).toEqual([]);
  expect(search(docs, 'treino tric')).toEqual([{ kind: 'treino', items: [docs[2]] }]);
});
