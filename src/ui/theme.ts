// Tokens do PYRE. Regras de uso em docs/design-system.md.
// Preto, branco e um azul só. Nada de brilho nem degradê.
export const colors = {
  bg: '#000000',
  surface: '#0F0F11',
  surface2: '#151517',
  surface3: '#222225',
  border: '#1E1E21',
  borderStrong: '#3C3C42',
  glass: 'rgba(15,15,17,0.92)', // painel sobre o mapa (na web fica mais translúcido, com desfoque)
  accent: '#206CFF', // ação principal, agora e progresso; texto em cima usa onPrimary
  accentSoft: '#9DBFFF', // o mesmo azul, claro: descanso, pausa e texto pequeno sobre preto
  danger: '#FF8497', // só apagar e erro
  text: '#FFFFFF',
  textMuted: '#A3A3AB',
  textDim: '#85858E',
  onPrimary: '#FFFFFF', // sobre o azul
  onLight: '#000000', // sobre o branco
  paperLine: '#C9CBD3', // pauta da ficha de papel
  paperText: '#5A5C66', // texto impresso na ficha
} as const;

export const radius = { sm: 10, md: 14, lg: 18, sheet: 24, pill: 999 } as const;

export const font = {
  regular: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semibold: 'Figtree_600SemiBold',
  bold: 'Figtree_800ExtraBold',
  hand: 'CoveredByYourGrace', // a caneta: só anotação curta, nunca texto de leitura
} as const;
/** Números grandes: cronômetro, carga, distância, kcal. */
export const digits = 'Oxanium_600SemiBold';

// Números tabulares obrigatórios em relógios, cargas, kcal, macros e contadores.
export const tabular = { fontVariant: ['tabular-nums' as const] };
