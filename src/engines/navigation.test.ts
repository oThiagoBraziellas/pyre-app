import { section, visible } from '../ui/navigation/destinations';

test('a barra respeita os módulos e marca a aba de origem', () => {
  expect(visible().map((d) => d.key)).toEqual(['inicio', 'treino', 'dieta', 'comunidade', 'sono', 'estudos', 'perfil']);
  expect(visible({ agenda: false, treino: false, dieta: false, estudos: true, sono: false }).map((d) => d.key)).toEqual(['inicio', 'comunidade', 'estudos', 'perfil']);
  expect(section('agenda')).toBe('inicio');
  expect(section('corrida')).toBe('treino');
  expect(section('evolucao')).toBe('perfil');
  expect(section('sono')).toBe('sono');
});
