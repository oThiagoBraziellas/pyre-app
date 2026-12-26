# PYRE: regras visuais

Decisões do Thiago em 26/12/2026: linguagem de app de treino brasileiro (referência de estudo: FitFolio, sem copiar marca, mascote ou textos), azul no lugar do vermelho, sem bonecos cinza, Pyre só com a cabeça.

## Cor (`src/ui/theme.ts`)
- Preto puro, branco e um azul só. Sem brilho, sem degradê, sem segunda cor de destaque.
- `accent` azul: ação principal, agora e progresso. Texto em cima usa `onPrimary` (branco).
- `accentSoft`: o mesmo azul, claro. Descanso, pausa e texto pequeno azul sobre preto.
- Sobre branco use `onLight` (preto), nunca `onPrimary`.
- `danger` só em apagar e erro.

## Texto
- Figtree. Título de tela com 17, no centro. Números grandes em Oxanium (`num` com 20 ou mais).

## Exercícios (`src/ui/figure`)
- Desenho de linha de ilustrador: `Figure` alterna as posições; `ExerciseThumb` é linha preta em círculo branco; `ThumbStack` empilha.
- Arquivos em `assets/exercicios`, licença CC BY-SA 4.0 com crédito em Termos de uso. Exercício novo: entra em `scripts/exercise-art.json` e roda `scripts/exercise-art.py`; `strength.test.ts` cobra.
- `MuscleMap` segue a mesma linha branca, com o músculo em azul.

## Pyre (`src/ui/mascot`)
- Só a cabeça: felino grafite, três listras azuis, dois olhos claros verticais. Sem boca, pelo ou focinho.
- Aparece para falar: cadastro, assistente, avisos, descanso, fim de treino e tela vazia.

## Peças
- `RingRow`: até quatro anéis pequenos ligados por uma linha, no topo de Hoje, Treino e Comida.
- `HubBar`: perfil e sequência de um lado, busca e assistente do outro.
- Barra em pílula só com ícones (com nome acessível) e o botão de mais ao lado.
- Séries em pílulas de carga e repetição. A série da vez tem contorno azul.
- Bloco azul chapado: só boas-vindas, sequência e treino concluído.

## Movimento (`src/ui/motion`)
- `Reveal` escalona a entrada dos blocos; `Press` dá mola ao toque; `useCount` sobe os números.
- Quem pede menos movimento no aparelho recebe tudo parado.
