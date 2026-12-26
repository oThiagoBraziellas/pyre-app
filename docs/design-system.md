# PYRE: regras visuais

Referências do Thiago: corrida com mapa escuro e limão; treino em blocos com laranja-fogo, brilho e calendário.
Decisões de 26/12/2026: laranja-fogo como cor principal, movimento esportivo e forte, e o Pyre como único mascote. O mascote não tem corpo.

## Cor (`src/ui/theme.ts`)
- `accent` laranja-fogo: ação principal, agora, progresso. Texto em cima usa `onPrimary` (escuro), nunca branco em texto pequeno.
- `ember` âmbar: descanso, pausa e fim dos degradês.
- `run` limão: só corrida (rota, botões, números da corrida, dia de corrida no calendário).
- `power` roxo: só força no calendário e luz da noite no sono.

## Pyre (`src/ui/mascot`)
- Só a cabeça, nunca com corpo: felino grafite, três listras vermelhas, dois olhos claros verticais. Sem boca, pelo ou focinho.
- Reage pelo olhar (`Mood`). `PyreHero` em destaque; `PyreSays` para recados; `PyreEmpty` em tela vazia.

## Exercícios (`src/ui/figure`)
- Pessoa cinza desenhada em código faz o movimento, com o músculo aceso em laranja. Não é o mascote.
- `rig.ts` (esqueleto), `moves.ts` (um movimento por exercício). Exercício novo exige movimento; `strength.test.ts` cobra.

## Peças
- `HotCard`: borda em brasa que pulsa. Um por tela, no que importa agora.
- `Flames` e `StreakCard`: fogo em movimento, para sequência e conquista.
- `Embers`: brasas que sobem uma vez, ao concluir treino ou corrida.
- `Tile`: bloco do painel com rótulo e número grande.
- `Ring`: segmentos por série; `live` liga o pulso.

## Movimento (`src/ui/motion`)
- `Reveal` escalona a entrada dos blocos; `Press` dá mola ao toque; `useCount` sobe os números; `useLoop` só roda com a tela aberta.
- Quem pede menos movimento no aparelho recebe tudo parado.
