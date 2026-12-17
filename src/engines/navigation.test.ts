import { section, visibleDestinations } from '../ui/navigation/destinations';

test('a barra respeita módulos e mantém atalhos na seção Mais', () => {
  expect(visibleDestinations().map(d => d.key)).toEqual(['hoje', 'agenda', 'treino', 'dieta', 'mais']);
  expect(visibleDestinations({ agenda: false, treino: false, dieta: false, estudos: true, sono: false })
    .map(d => d.key)).toEqual(['hoje', 'mais']);
  expect(section('estudos')).toBe('mais');
  expect(section('agenda')).toBe('agenda');
});
