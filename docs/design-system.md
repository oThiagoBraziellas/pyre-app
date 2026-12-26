# Design system do PYRE

Escuro, com números grandes e uma cor de ação. A tela responde "o que eu faço agora?" e sai do caminho.
Valores em `src/ui/theme.ts` e `src/ui/tokens`; peças em `src/ui/components.tsx`.

## Cor
| Papel | Token |
|---|---|
| Fundo | `bg` |
| Cartão, campo | `surface` |
| Controle, folha | `surface2`, `surface3` |
| Painel sobre o mapa | `glass` |
| Fio, contorno | `border`, `borderStrong` |
| Texto | `text`, `textMuted`, `textDim` |
| Ação principal, agora, feito, trajeto | `accent` (verde-limão, com `onPrimary` por cima) |
| Esforço: descanso, ritmo, séries por músculo | `heat` (coral) |
| Erro e ação que apaga | `danger` |

Verde-limão e coral nunca decoram: cada uso tem um dos papéis acima. Sem gradiente, sombra colorida ou brilho.

## Tipo
Figtree: `regular`, `medium`, `semibold` e `bold` (só título de tela e número principal). Número principal 56 a 64, título 28 a 34, seção 18, texto 15, apoio 13. Números usam `num` (largura fixa). Sem texto em caixa alta.

## Forma
- Cantos: 12 no controle, 16 no botão, 24 no cartão, 28 na folha e no painel.
- `Card` é para o bloco principal e pares de números. Lista é linha com fio.
- Um botão cheio por bloco. As outras ações são `outline`, `ghost` ou `light`.
- `Ring` mostra séries (em segmentos), descanso e foco. `MonthGrid` mostra o mês de treino. `Timeline` mostra o dia.
- Toda aba usa `TopBar` com `HubActions`; todo título interno é `Section`.

## Texto
- Estimativa leva `~` e nunca parece medida exata (calorias, gasto).
- Sem culpa: descanso não quebra sequência, falha perdoada é dita em voz calma.
- Sugestão traz o motivo e um botão; nada muda no treino sozinho. O app não adapta treino por dor.

## Acesso
Alvo de toque de 44 px, foco visível no teclado, estado nunca só por cor, animação desligada quando o sistema pede menos movimento.
