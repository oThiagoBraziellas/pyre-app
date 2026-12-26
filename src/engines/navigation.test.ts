import { section, visible } from '../ui/navigation/destinations';

test('a barra respeita os módulos e marca a aba de origem', () => {
  expect(visible().map((d) => d.key)).toEqual(['hoje', 'treino', 'dieta', 'estudos', 'evolucao']);
  expect(visible({ agenda: false, treino: false, dieta: false, estudos: true, sono: false }).map((d) => d.key)).toEqual(['hoje', 'estudos', 'evolucao']);
  expect(section('agenda')).toBe('hoje');
  expect(section('corrida')).toBe('treino');
});
