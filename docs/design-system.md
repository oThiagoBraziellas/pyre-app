# PYRE: regras visuais

Decisões do Thiago em 26/12/2026: identidade própria (nada de parecer cópia do app de referência), gente desenhada em linha em todas as partes, mascote vivo e muita animação.

## A ideia: o palco e a barra
- **Palco** (`src/ui/Palco.tsx`): painel azul chapado com uma pessoa em linha branca fazendo o que a tela trata, e uma anilha girando ao fundo. É o cabeçalho das telas internas e o cartão principal das abas. Um por área da tela.
- **Barra de anilhas** (`src/ui/Barra.tsx`): o progresso do dia carrega a barra. Substitui anéis no resumo.
- Título nunca quebra no meio da palavra: o `Palco` calcula o corpo pela largura.

## Cor (`src/ui/theme.ts`)
- Preto puro, branco e um azul só. Sem brilho, sem degradê, sem segunda cor de destaque.
- `accent`: ação principal, agora e progresso. Texto em cima usa `onPrimary`.
- `accentSoft`: descanso, pausa e texto pequeno azul sobre preto.
- `danger` só em apagar, erro e emergência.

## Texto
- Títulos em Barlow Condensed ExtraBold (`weight="display"`). O resto em Figtree. Números de leitura com `num`.
- Frase curta, de gente. Sem estatística de terceiros e sem número que não saia dos dados da pessoa.

## Desenhos (`src/ui/figure`)
- `Figure` alterna três posições; exercícios em `assets/exercicios`, cenas do dia a dia em `assets/cenas`. Nunca imagem gerada por IA.
- Licença CC BY-SA 4.0 (Everkinetic e Bryl Lim), com crédito em Termos de uso.

## Pyre (`src/ui/mascot`)
- Só a cabeça: tigre branco de listras azuis, contorno preto. Olha, pisca, mexe as orelhas, reage ao toque e muda de humor conforme o momento.
- Aparece quando fala ou acompanha. Não comemora em cima de aviso de saúde.

## Movimento
- Molas curtas; toda entrada termina em menos de meio segundo. Com movimento reduzido no aparelho, tudo aparece parado e completo.

## Sugestões
- Uma por vez, com ação, "Por quê?" e outras saídas. Desfazer sempre. Nunca nota geral de saúde.
