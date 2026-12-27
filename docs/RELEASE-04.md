# RELEASE-04: entrega

Data: 27/12/2026. Ramo: `feat/release-04`. A publicação da web foi pedida por Thiago depois da entrega; o estado abaixo é o da entrega.
Escopo alterado: `src/**` e este documento. Backend, infraestrutura, `.ai/`, `AGENTS.md` e ativos não foram tocados.

## Decisão de lançamento

| Plataforma | Decisão | O que falta |
| --- | --- | --- |
| Web | Pronta para homologação; publicação depende dos itens ao lado | Aviso real em navegador com inscrição ativa, assistente online com modelo, comunidade com duas contas, recuperação de senha por e-mail real |
| Android | **Bloqueada** | Nada foi executado em aparelho: notificações, GPS com tela bloqueada, Health Connect, relógio, câmera |
| iOS | **Bloqueada** | Mesmos testes em aparelho, com Apple Saúde e Apple Watch |

Nenhum P0 conhecido ficou aberto no que foi testado na web. Isso não cobre o que está marcado como "não testado".

### Três riscos principais

1. **Celular sem prova.** A web não comprova lembrete, segundo plano, GPS nem relógio.
2. **Dois aparelhos sem internet editando o mesmo dia.** O servidor fica com a última gravação do documento inteiro. O app protege a prévia antiga quando já sincronizou, mas não funde duas edições feitas offline.
3. **Conteúdo de saúde sem revisão profissional.** Metas, referência de proteína, horário do último café e projeção de peso são estimativas gerais.

## Resultado dos comandos

| Comando | Resultado |
| --- | --- |
| `npm run typecheck` | passou |
| `npm test -- --runInBand` | 43 suítes, 319 testes, 1 snapshot; antes eram 42 e 302 |
| `npx jest --listTests` | `routine`, `contextDay`, `navigation`, `schedule` e `replan` coletados |
| `npm run build:web` | exportou (rodado em cópia da árvore, com API local) |
| Provas no navegador | 62 verificações, 62 passaram |

## Provas da seção 6

| # | Prova | Estado |
| --- | --- | --- |
| 1 | Refeição 17h30, espera de 60 min: treino 18h30 e estudo 19h25, uma aplicação, desfazer, reabrir | aprovado |
| 2 | Plantão às 19h: versão de 27 min às 18h30, sem invadir o plantão, com opção de levar o treino completo para outro dia | aprovado |
| 3 | Cansaço, energia alta, sono ausente e Sono desligado | aprovado |
| 4 | Treino e foco preservados após mudar a agenda e reabrir; prévia antiga não sobrescreve mudança de outro aparelho | aprovado |
| 5 | Só Estudos, sem perfil social nem permissões, chega à revisão sem ver outras áreas | aprovado |
| 6 | Limite de lembretes: abrir, cancelar, salvar, reabrir e conferir no servidor | aprovado, com inscrição simulada só no teste |
| 6 | Falha de gravação: o painel fica aberto, avisa e o valor antigo continua | aprovado |
| 6 | Sair sem internet com pendência, cancelar, sair online, entrar com outra conta | aprovado |
| 7 | 320, 390, 430 px e computador, foco do teclado, nome e tamanho dos controles | aprovado |
| 7 | Letra grande | aprovado com zoom de 160%; ajuste do sistema no celular não testado |
| 7 | Leitor de tela real e teclado virtual aberto | não testado |
| 8 | iOS, Android, relógio, segundo plano, lembrete real | bloqueado: sem aparelho autorizado |

## Lote 2: Perfil e configurações

| Item | Estado |
| --- | --- |
| Lista curta com o valor atual em cada linha | aprovado |
| Limite de lembretes com Cancelar e Salvar | aprovado; só vale para avisos web, enviados pelo servidor |
| Link do widget só após confirmação, com desativação no servidor, sem mostrar o endereço | aprovado |
| "Como o plano foi ajustado" | aprovado |
| Edição pontual; ligar área pede só o dado que falta; cancelar não grava | aprovado |
| Denúncias e moderação dentro da segurança da comunidade | aprovado na navegação; a permissão de moderador é decidida pelo servidor e não foi testada com conta moderadora |
| Sair, limpar aparelho e excluir conta separados | aprovado: limpar sem internet não apaga nada e, com internet, refaz a cópia; excluir exige a senha certa e encerra a conta |

## Lote 3: navegação e aparência

- **Hoje** é a primeira tela. `/inicio` continua funcionando e leva a ela.
- Barra: Hoje, até dois atalhos escolhidos, Áreas e Perfil. No computador, a lateral mostra as mesmas áreas.
- Rotas: 66 arquivos de tela; nenhum link interno aponta para tela inexistente.
- Animações param quando a tela sai de foco; "Reduzir movimento" e alto contraste do navegador são respeitados.

| Removido | Motivo |
| --- | --- |
| Fotos de banco de imagem e frases de efeito | Não ajudavam a decidir nada |
| Tela "Em um ano são N treinos" do cadastro | Não era uma pergunta |
| Cartão do dia repetido, chama e rosto no topo | Repetiam informação |
| Nomes "Analista", "Copiloto" e "Autônomo" | Trocados pelo que cada opção permite |
| Exemplos do assistente de áreas desligadas | Propaganda de área que a pessoa não usa |

| Movido | Para |
| --- | --- |
| Sequências e pontos | Evolução, opcional |
| Explorar e clubes | Comunidade |
| Denúncias e moderação | Segurança da comunidade |

Mantidos: identidade preta, branca e azul, figuras de linha, tigre, barra com anilhas, cartões escolhidos e a ordem deles.

## Lote 4: inteligência

- Uma conta só. O cartão, as áreas e "Remarcar o dia" dão a mesma sugestão. Antes, para o mesmo dia, uma tela dizia 21h e outra 17h15.
- Uma noite curta sozinha não muda o plano (hipótese de produto).
- A prévia mostra antes, depois, motivo, dados usados e o que ficou de fora.
- Tudo é gravado junto. Se algo mudou, a prévia antiga é recusada.

## Lote 5: jornadas

| Jornada | O que mudou | Estado |
| --- | --- | --- |
| Boas-vindas, login, cadastro | Cada pergunta diz para que serve; link vencido leva a pedir outro | cadastro aprovado; e-mail real não testado |
| Agenda | Mudar ou apagar só um dia da série; leitura externa entra inteira ou não entra | exceção aprovada; agenda externa real não testada |
| Tarefas e hábitos | Concluir e desfazer | aprovado |
| Treino | Início, pausa, reabertura e resumo | aprovado |
| Corrida | Anotar sem GPS, identificada como manual; o trajeto só é apagado depois de salvo | manual aprovada; GPS real não testado |
| Alimentação | Busca sem acento e leitura de texto | aprovado; foto e câmera não testadas |
| Estudos | Foco continua após fechar; sessão não conta duas vezes | aprovado |
| Sono e Evolução | Textos e durações | telas conferidas; fuso e conflito com relógio não testados |
| Assistente | Permissões claras | uso local conferido por testes; online não testado |
| Comunidade | Entradas reorganizadas | telas conferidas; duas contas não testadas |
| Conta | Nada da conta anterior aparece | aprovado |

## Defeitos encontrados e corrigidos

| Nível | Defeito |
| --- | --- |
| P0 | Web sem internet: abrir uma tela ainda não carregada apagava o app inteiro |
| P0 | Corrida: falha ao salvar apagava o trajeto |
| P1 | Sugestões diferentes para o mesmo dia |
| P1 | Foco de estudo se perdia ao fechar |
| P1 | Editar um dia da série mudava todos |
| P1 | Treino adiado não encontrava a ficha |

## Pendências

| Nível | Pendência | Responsável |
| --- | --- | --- |
| P1 | Links de widget criados antes desta versão não aparecem para desativar; falta uma listagem no servidor | Backend |
| P1 | Testes em Android, iOS e relógios | Codex / Thiago |
| P1 | Contato de privacidade em `/privacidade` é um e-mail pessoal; confirmar o canal oficial | Privacidade |
| P1 | Recarregar a web sem internet não abre o app: as telas não ficam guardadas para uso offline | Produto / infraestrutura |
| P2 | `assets/fotos` ficou sem uso e pode sair do pacote | Codex |
| P2 | `README.md` e `docs/design-system.md` precisam refletir Hoje, Áreas e Configurações | Codex |
| Revisão | Textos de saúde, termos, privacidade e fichas das lojas | Responsáveis de cada área |

Este documento não declara conformidade jurídica ou clínica.

## Divergência registrada

A especificação pedia Sonnet. Thiago autorizou seguir em Opus nesta tarefa. Não houve subagentes.

## Arquivos

Novos: `src/app/configuracoes/{index,rotina,areas,aparencia}.tsx`, `src/app/editar-perfil.tsx`, `src/app/(tabs)/areas.tsx`, `src/engines/routine.ts` e teste, `src/state/prefs.ts`, `src/ui/{settings,ExternalLink,ScreenFailed}.tsx`, `src/ui/preload.ts` e `preload.web.ts`.
Removido: `src/ui/Inspire.tsx`.
A lista completa, com cada linha alterada, está em `release-04-src.patch`.

## Evidências, reprodução e reversão

Pasta local: `~/Downloads/Pyre-RELEASE-04-evidencias` (`antes`, `depois`, `provas`, `scripts`, resultados e patch). Só dados sintéticos.

1. Suba um Postgres e o `backend` locais, e gere a web com `EXPO_PUBLIC_API_URL` apontando para eles.
2. Ajuste os endereços e a pasta `S` em `scripts/lib.mjs`; crie `shots/provas` nela.
3. Rode `node p1.mjs`, `p4`, `p5`, `p7`, `p8` e `p9`, no máximo dois ao mesmo tempo.

Para voltar ao estado recebido, na raiz do projeto: `patch -R -p1 < release-04-src.patch`. A reversão foi testada em uma cópia. Os campos novos nos dados são opcionais. Depois de reverter, um dia retirado de uma série volta a aparecer.
