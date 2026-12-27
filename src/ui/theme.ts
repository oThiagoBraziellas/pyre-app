// Tokens do PYRE. Regras de uso em docs/design-system.md.
// Preto, branco e um azul só. Nada de brilho nem degradê.
export const colors = {
  bg: '#000000',
  surface: '#151517',
  surface2: '#1C1C1F',
  surface3: '#29292D',
  border: '#26262A',
  borderStrong: '#3C3C42',
  glass: 'rgba(15,15,17,0.92)', // painel sobre o mapa (na web fica mais translúcido, com desfoque)
  accent: '#155CEF', // ação principal, agora e progresso; texto em cima usa onPrimary
  accentSoft: '#9DBFFF', // o mesmo azul, claro: descanso, pausa e texto pequeno sobre preto
  danger: '#FF8497', // só apagar e erro
  text: '#FFFFFF',
  textMuted: '#A3A3AB',
  textDim: '#85858E',
  onPrimary: '#FFFFFF', // sobre o azul
  onLight: '#000000', // sobre o branco
} as const;

export const radius = { sm: 8, md: 12, lg: 16, card: 20, sheet: 24, pill: 999 } as const;

export const font = {
  regular: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semibold: 'Figtree_600SemiBold',
  bold: 'Figtree_800ExtraBold',
  display: 'BarlowCondensed_800ExtraBold', // título e número de placa: condensado, como letreiro de academia
} as const;
/** Números grandes: cronômetro, carga, distância, kcal. */
export const digits = 'Oxanium_600SemiBold';

// Números tabulares obrigatórios em relógios, cargas, kcal, macros e contadores.
export const tabular = { fontVariant: ['tabular-nums' as const] };
