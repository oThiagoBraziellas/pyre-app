# PYRE: regras visuais

Decisões do Thiago em 26/12/2026: identidade própria (nada de parecer cópia do app de referência), gente desenhada em linha em todas as partes, mascote vivo e muita animação.

## A ideia: o palco e a barra
- **Palco** (`src/ui/Palco.tsx`): painel azul chapado com uma pessoa em linha branca fazendo o que a tela trata, e uma anilha girando ao fundo. É o cabeçalho das telas internas e o cartão principal das abas. Um por área da tela.
- **Barra de anilhas** (`src/ui/Ring.tsx`): o progresso do dia carrega a barra. Substitui anéis no resumo.
- Título nunca quebra no meio da palavra: o `Palco` calcula o corpo pela largura.

## Navegação
- Barra flutuante com sete abas, só ícones com nome acessível: Início, Treino, Comida, Comunidade, Sono, Estudos e Perfil. Módulo desligado some. O conteúdo reserva espaço por `BarSpace` (`src/ui/layout/bar.ts`).
- O botão de mais fica no topo no celular: flutuando ele cobria botões. No computador, no canto.
- Início abre em Explorar e Clubes, com busca, conversas e notificações no topo. "Seus cartões" é escolhido e ordenado pela pessoa (`settings.cards`).
- Fotos de banco (`assets/fotos`, CC0) só em "Para se inspirar", com crédito. Nunca como se fossem usuários.

## Cor (`src/ui/theme.ts`)
- Preto puro, branco e um azul só. Sem brilho, sem degradê, sem segunda cor de destaque.
- `accent`: ação principal, agora e progresso. Texto em cima usa `onPrimary`.
- `accentSoft`: descanso, pausa e texto pequeno azul sobre preto.
- `danger` só em apagar, erro e emergência.

## Texto
- Títulos em Barlow Condensed ExtraBold (`weight="display"`). O resto em Figtree. Números de leitura com `num`.
- Frase curta, de gente. Sem estatística de terceiros e sem número que não saia dos dados da pessoa.

## Desenhos (`src/ui/figure`)
- 307 exercícios. Refazer: `scripts/exercise-art.py`, depois `scripts/box-jump.py` e `scripts/scene-art.py`. O traço original é mantido: nada de esqueleto, que quebrava as linhas.
- A troca de quadro é seca. Passagem suave mostra dois corpos ao mesmo tempo.
- `Figure` alterna três posições; exercícios em `assets/exercicios`, cenas do dia a dia em `assets/cenas`. Nunca imagem gerada por IA.
- Licença CC BY-SA 4.0 (Everkinetic e Bryl Lim), com crédito em Termos de uso.

## Pyre (`src/ui/mascot`)
- Só a cabeça, traçada sobre o mascote do Thiago: grafite, orelhas curtas, três listras azuis na testa e olhos em cápsula acesos. Sem boca: o humor está nos olhos. Olha, pisca e reage ao toque.
- Aparece quando fala ou acompanha. Não comemora em cima de aviso de saúde.

## Movimento
- Molas curtas; toda entrada termina em menos de meio segundo. Com movimento reduzido no aparelho, tudo aparece parado e completo.

## Sugestões
- Uma por vez, com ação, "Por quê?" e outras saídas. Desfazer sempre. Nunca nota geral de saúde.

## Atualização de 27/12 • VISUAL-05
Prevalece sobre instruções conflitantes acima. Nas cenas cotidianas usar os vetores de src/ui/figure/scenes.tsx. Reservar anatomia para movimento e treino, sem aplicar tintColor à base colorida. Palco sem anilha giratória ou toque decorativo. Formulários de acesso sem ilustração. Cards do resumo pessoal priorizam o nome, o dado e a ação. Ver docs/Visual-05.md.

## Cartaz (27/12, escolha do Thiago)
Prevalece sobre tudo acima, inclusive a VISUAL-05.
- Entrada (`src/ui/Cartaz.tsx`): boas-vindas, login e nova senha abrem com o pôster azul "SEU RITMO". Treino, prato, livro e lua aparecem juntos: o PYRE não é só treino.
- Desenhos: corpo branco, contorno preto e sombra azul-clara, sem círculo em volta. Vale para os exercícios (`scripts/print-art.cjs`) e para os objetos (`scenes.tsx`).
- Ícones cheios em `src/ui/icons.ts`, traçados do Phosphor (MIT). Comandos (voltar, mais, fechar) em traço grosso.
- Anéis ligados (`Aneis`, em `Ring.tsx`) no topo das abas, no lugar da barra de anilhas. Com letra grande do sistema viram lista.
- Atalhos em blocos (`Actions`), fichas e áreas em grade de duas colunas (`Grid`, `StickerCard`). Cartão sem borda.
- Escolha marcada fica branca com texto preto. Azul é da ação principal e do cartão do momento.
- Barra inferior só com ícones e nome acessível.
