// Tokens do PYRE (Brand Book + telas de referência). Tema único OLED dark.
export const colors = {
  bg: '#000000',
  outside: '#050505',
  surface: '#121212',
  surface2: '#1A1A1A',
  surface3: '#242424',
  border: '#242424',
  borderStrong: '#333333',
  accent: '#B90B14',
  accentDeep: '#B90B14',
  crimson: '#8F0912',
  bordeaux: '#680712',
  accentSoft: 'rgba(185,11,20,0.14)',
  text: '#FFFFFF',
  textMuted: '#B8B8BC',
  textDim: '#99999F',
  onPrimary: '#000000',
  ok: '#22C55E',
  okSoft: 'rgba(34,197,94,0.14)',
  carbohydrate: '#F97316',
  pending: '#FFB767',
  track: '#49494D',
} as const;

export const radius = { sm: 8, md: 12, lg: 16, card: 22, sheet: 24, pill: 999 } as const;
export const space = (n: number) => n * 4;

export const font = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
} as const;

// Números tabulares obrigatórios em relógios, cargas, kcal, macros e contadores.
export const tabular = { fontVariant: ['tabular-nums' as const] };
