import { bar, rail, section } from '../ui/navigation/destinations';

const all = { agenda: true, treino: true, dieta: true, estudos: true, sono: true };
const none = { agenda: false, treino: false, dieta: false, estudos: false, sono: false };
const keys = (x: { key: string }[]) => x.map((d) => d.key);

test('a barra tem no máximo cinco lugares e não deixa buraco', () => {
  expect(keys(bar(all))).toEqual(['hoje', 'treino', 'dieta', 'areas', 'perfil']);
  expect(keys(bar({ ...none, estudos: true }))).toEqual(['hoje', 'estudos', 'areas', 'perfil']);
  expect(keys(bar(none))).toEqual(['hoje', 'areas', 'perfil']);
});
test('a ordem escolhida vale, e área desligada sai da barra', () => {
  expect(keys(bar(all, ['sono', 'treino']))).toEqual(['hoje', 'sono', 'treino', 'areas', 'perfil']);
  expect(keys(bar({ ...all, sono: false }, ['sono', 'treino']))).toEqual(['hoje', 'treino', 'areas', 'perfil']);
  expect(keys(bar(all, []))).toEqual(['hoje', 'areas', 'perfil']);
});
test('rotas internas marcam a aba de origem ou Áreas', () => {
  const tabs = keys(bar(all));
  expect(section('corrida', tabs)).toBe('treino');
  expect(section('sono', tabs)).toBe('areas');
  expect(section('post', tabs)).toBe('areas');
  expect(section('evolucao', tabs)).toBe('perfil');
  expect(section('inicio', tabs)).toBe('hoje');
  expect(section('post', keys(rail(all)))).toBe('comunidade');
  expect(section('evolucao', keys(rail(all)))).toBe('evolucao');
});
test('no computador todas as áreas ativas ficam à vista', () => {
  expect(keys(rail(all))).toEqual(expect.arrayContaining(['treino', 'dieta', 'estudos', 'sono', 'agenda', 'planejamento', 'comunidade']));
  expect(keys(rail(none))).not.toContain('agenda');
});
