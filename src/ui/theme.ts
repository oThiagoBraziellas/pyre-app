// Tokens do PYRE. Regras de uso em docs/design-system.md.
// Verde-limão é ação e "agora". Coral é esforço (batimento, descanso). Vermelho é erro ou apagar.
export const colors = {
  bg: '#0B0C0A',
  surface: '#161814',
  surface2: '#1C1F1A',
  surface3: '#272B24',
  border: '#24271F',
  borderStrong: '#3B4035',
  glass: 'rgba(22,24,20,0.88)', // painel sobre o mapa
  accent: '#D3FB52', // ação principal e agora; texto em cima usa onPrimary
  heat: '#FF6A45', // esforço
  danger: '#FF7A72',
  text: '#F7F8F3',
  textMuted: '#A9AEA1',
  textDim: '#878C80',
  onPrimary: '#12150B',
} as const;

export const radius = { sm: 12, md: 16, lg: 24, sheet: 28, pill: 999 } as const;

export const font = {
  regular: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semibold: 'Figtree_600SemiBold',
  bold: 'Figtree_800ExtraBold', // só números grandes e títulos de tela
} as const;

// Números tabulares obrigatórios em relógios, cargas, kcal, macros e contadores.
export const tabular = { fontVariant: ['tabular-nums' as const] };
