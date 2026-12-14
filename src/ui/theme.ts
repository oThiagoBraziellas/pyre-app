// Tokens do PYRE (Brand Book + telas de referência). Tema único OLED dark.
export const colors = {
  bg: '#0A0A0A',
  outside: '#050505',
  surface: '#141414',
  surface2: '#121212',
  surface3: '#1C1C1C',
  border: '#242424',
  borderStrong: '#333333',
  accent: '#B90B14',
  signal: '#FF726D',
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
  carb: '#F97316',
} as const;

export const radius = { sm: 10, md: 14, lg: 18, pill: 999 } as const;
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
