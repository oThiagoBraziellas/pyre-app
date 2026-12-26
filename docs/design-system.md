# Design system do PYRE

Preto, branco e uma linha do tempo. A marca é firme, atlética e silenciosa: a tela responde "o que eu faço agora?" e sai do caminho.
Valores em `src/ui/theme.ts` e `src/ui/tokens`; peças em `src/ui/components.tsx`.

## Cor
| Papel | Token |
|---|---|
| Fundo | `bg` |
| Cartão, campo | `surface` |
| Controle, folha | `surface2`, `surface3` |
| Fio entre linhas, contorno de botão | `border`, `borderStrong` |
| Texto | `text`, `textMuted`, `textDim` |
| Preenchimento vermelho | `accent` |
| Vermelho em texto e ícone | `signal` |

O vermelho só aparece em três casos: agora ou hoje, erro, e ação que apaga. Seleção, progresso e ação comum são brancos. Nunca usar `accent` como cor de texto: o contraste é baixo no preto.

## Tipo
Inter em três pesos: `regular`, `medium`, `semibold`. Título de tela 26, seção 17, texto 15, apoio 13. Números usam `num` (largura fixa). Sem texto em caixa alta.

## Forma
- Lista é linha com fio (`ListItem`, `LinkRow`), não pilha de cartões. `Card` fica para o bloco principal da tela.
- Cantos: 8 no controle pequeno, 10 no botão, 14 no cartão, 20 na folha. Sem brilho, gradiente ou faixa lateral.
- Um botão cheio por tela. As outras ações são `outline` ou `ghost`.
- Todo cabeçalho é `TopBar`; todo título interno é `Section`; toda semana é `WeekStrip`.
- `Timeline` é a assinatura: trilho único e ponto vermelho no agora.
- O símbolo aparece com 24 px ou mais, o wordmark com 96 px ou mais, e nenhum se repete em cabeçalho.

## Acesso
Alvo de toque de 44 px, foco visível no teclado, estado nunca só por cor, animação desligada quando o sistema pede menos movimento.
