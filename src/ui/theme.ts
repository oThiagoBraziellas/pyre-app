// Tokens do PYRE. Regras de uso em docs/design-system.md.
// Laranja-fogo é o app. Limão é só da corrida. Roxo é força no calendário. Âmbar é descanso.
export const colors = {
  bg: '#121113',
  surface: '#1D1C1F',
  surface2: '#242327',
  surface3: '#323035',
  border: '#2C2A2F',
  borderStrong: '#4B474F',
  glass: 'rgba(34,34,36,0.90)', // painel sobre o mapa (na web fica mais translúcido, com desfoque)
  accent: '#FF4A2B', // ação principal e agora; texto em cima usa onPrimary
  ember: '#FFB02E', // descanso, fogo e quilômetros
  run: '#DBFF4A', // só corrida
  power: '#6A45FF', // só força no calendário
  heat: '#FFB02E',
  danger: '#FF8497',
  text: '#FFFFFF',
  textMuted: '#B5B2B9',
  textDim: '#918D96',
  onPrimary: '#190502',
} as const;

export const radius = { sm: 14, md: 18, lg: 28, sheet: 32, pill: 999 } as const;

// Brilho quente por dentro da borda e em volta, como brasa.
export const glow = {
  card: 'inset 0px 0px 34px rgba(255,74,43,0.55), inset 0px 0px 6px rgba(255,120,80,0.55)',
  button: '0px 6px 24px rgba(255,74,43,0.38)',
  run: '0px 6px 24px rgba(219,255,74,0.28)',
} as const;

export const font = {
  regular: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semibold: 'Figtree_600SemiBold',
  bold: 'Figtree_800ExtraBold', // só números grandes e títulos de tela
} as const;

// Números tabulares obrigatórios em relógios, cargas, kcal, macros e contadores.
export const tabular = { fontVariant: ['tabular-nums' as const] };
