// Tokens do PYRE. Regras de uso em docs/design-system.md.
// Grafite, branco e um azul só: ele marca o agora e o que foi feito. Botão principal é branco.
export const colors = {
  bg: '#0E0E10',
  surface: '#17171A',
  surface2: '#1D1D21',
  surface3: '#28282D',
  border: '#232328',
  borderStrong: '#44444C',
  glass: 'rgba(15,15,17,0.92)', // painel sobre o mapa (na web fica mais translúcido, com desfoque)
  accent: '#155CEF', // agora e feito; texto em cima usa onPrimary
  accentSoft: '#8FB3FF', // o mesmo azul, claro: descanso, pausa e texto pequeno sobre preto
  mark: '#D9D9D6', // barra, ponto e bloco que não são o de agora
  track: '#4A4A52', // o que já passou
  danger: '#FF8497', // só apagar e erro
  text: '#F3F3F1',
  textMuted: '#A6A6AE',
  textDim: '#8A8A93',
  onPrimary: '#FFFFFF', // sobre o azul
  onLight: '#0E0E10', // sobre o branco
} as const;

export const radius = { sm: 8, md: 12, lg: 16, card: 20, sheet: 24, pill: 999 } as const;

export const font = {
  regular: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semibold: 'Figtree_600SemiBold',
  bold: 'Figtree_800ExtraBold',
} as const;

// Números tabulares obrigatórios em relógios, cargas, kcal, macros e contadores.
export const tabular = { fontVariant: ['tabular-nums' as const] };
