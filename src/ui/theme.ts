// Tokens do PYRE. Regras de uso em docs/design-system.md.
// Vermelho é estado: "agora" ou ação destrutiva. Nunca decoração.
export const colors = {
  bg: '#000000',
  surface: '#0F0F10',
  surface2: '#141416',
  surface3: '#1C1C1F',
  border: '#1F1F22',
  borderStrong: '#343439',
  accent: '#B90B14', // preenchimento, com texto branco
  signal: '#F2474D', // o mesmo vermelho legível como texto, ícone ou traço no preto
  text: '#FFFFFF',
  textMuted: '#A3A3AA',
  textDim: '#85858D',
  onPrimary: '#000000',
} as const;

export const radius = { sm: 8, md: 10, lg: 14, sheet: 20, pill: 999 } as const;

export const font = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
} as const;

// Números tabulares obrigatórios em relógios, cargas, kcal, macros e contadores.
export const tabular = { fontVariant: ['tabular-nums' as const] };
