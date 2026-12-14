# PYRE Core — Requisitos

Formato EARS. Fontes: Brand Book (`docs/reference/brand`), 22 telas de referência (`docs/reference/screens`) e o pedido original. A especificação macro/micro (`PYRE_Especificacao_Telas_Macro_Micro.md`) **não foi anexada**; os itens marcados `[INFERIDO]` precisam de conferência (ver "Pendências" em design.md).

## Princípios (inegociáveis)
- P1 Zero gamificação: sem medalhas, streaks, moedas ou rankings. Só números e consistência.
- P2 Ação antes de dado: a Home responde "O que eu faço agora?" em menos de 3 s.
- P3 Mudança explícita e reversível: toda alteração automática mostra `Antes → Novo`, pede confirmação e permite desfazer.
- P4 Local-first: tudo funciona offline; a nuvem só sincroniza.
- P5 Tom de voz: frases curtas e factuais, sem exclamação nem cobrança.

## R1 Entrada e onboarding (telas 01–04)
1.1 Ao abrir sem sessão, o app mostra Welcome com `Começar →` e `Já tenho conta`.
1.2 `Começar` abre um onboarding conversacional com barra de progresso e botão voltar. Perguntas: objetivo (ex.: Hipertrofia), peso atual e peso alvo com projeção estimada, tipo de treino (Musculação, Corrida, Preparo para esportes), até 3 músculos prioritários no mapa corporal (frente/costas), dias de treino (Seg–Dom), restrições, horários (treino, estudo).
1.3 Os dados do onboarding são gravados localmente antes do login.
1.4 O login oferece Apple, Google e e-mail. Sem conta, o app continua usável offline.
1.5 Ao concluir, o app gera plano de treino (rotação), metas de dieta e janelas de rotina.

## R2 Home / Hoje (tela 05)
2.1 A Home mostra saudação, data, resumo semanal (treinos feitos/planejados, minutos de estudo), busca e perfil.
2.2 O **Bloco Agora** mostra o bloco atual (rótulo, janela, título, nº de exercícios, duração) com `Iniciar` e `Concluir`.
2.3 `Iniciar` abre o módulo do bloco. `Concluir` marca como feito e exibe toast `Desfazer` por tempo limitado.
2.4 Havendo dívida de sono relevante, a Home mostra faixa "Dívida de sono: N min. Aliviar X% do volume hoje." com `Ver ajuste`.
2.5 A Home mostra cartões de Treino de hoje e Dieta (kcal e barras P/C/G) e a Linha do Tempo do dia com `Replanejar o que sobrou`.
2.6 Navegação inferior de 5 itens. `[INFERIDO]` Hoje, Treino, Estudos, Dieta, Perfil; Progresso e Agenda por atalhos (as telas de referência divergem entre si, ver design.md §Pendências).

## R3 Replanejamento diário (tela 06)
3.1 `Replanejar` abre uma sheet com os blocos que serão movidos, em `hora antiga → hora nova`.
3.2 Os blocos respeitam janelas de trabalho/aula, alvo de sono e eventos fixos (iCal).
3.3 Blocos que não cabem aparecem em "Não coube hoje — mover para amanhã?" com toggle por bloco.
3.4 Nada é aplicado antes de `Aplicar mudanças`; `Cancelar` descarta. Após aplicar, existe `Desfazer`.
3.5 O resultado é determinístico: mesma entrada, mesma saída.

## R4 Treino (telas 07–10)
4.1 O hub mostra a semana (Seg–Dom), faixa de prontidão, a rotação ativa (A/B/C/D) com boneco 3D, `Iniciar Treino`, lista das outras fichas e `Nova ficha`.
4.2 Prontidão: com dívida de sono acima do limiar, o app propõe reduzir volume (ex.: 15%, 1 série nos compostos) com `Aplicar`, mostrando o diff por exercício. Nada muda sem confirmação.
4.3 O editor de ficha permite título, grupos musculares, exercícios (séries, reps, carga ou PC, descanso), reordenar, adicionar, `Cancelar` e `Salvar`.
4.4 O player mostra exercício N de M, carga anterior e evolução, timer de descanso (−15 s, pausar, +15 s), lista de séries (carga, reps, descanso), `+ Série`, `Próximo: <exercício>` e `Finalizar`. A tela permanece acesa.
4.5 O boneco 3D cinza fosco é a única mídia de exercício. Quando o perfil for informado, usa-se a variação M ou F.
4.6 O resumo da sessão mostra duração, volume total (com delta), séries concluídas/planejadas, queima estimada (MET) e destaques de carga. `Concluir e voltar` persiste a sessão.
4.7 O volume e a progressão de carga são calculados por motor, não digitados.

## R5 Dieta (telas 11–14)
5.1 O hub mostra kcal consumidas/meta, restante, barras de proteína, carboidrato e gordura, água com `+250` e `+500`, e refeições do dia com `Registrar` e `Trocar`.
5.2 `Trocar` abre sheet com alternativas e o diff de kcal e macros contra o original; `Aplicar troca` exige seleção.
5.3 `Registrar refeição` aceita Foto, Galeria, Texto e Voz, com contador de leituras diárias (ex.: 3/5).
5.4 Texto e voz são interpretados localmente contra a TACO e listados em "Revisão TACO", com gramas editáveis, remoção e `Adicionar alimento`. O total é recalculado. Só `Confirmar registro` grava.
5.5 Foto e galeria usam a Edge Function `meal-vision`, respeitando o limite diário. O resultado também passa pela revisão TACO.
5.6 O catálogo TACO funciona offline (selo "Offline"), com busca, filtros Todos/Recentes/Favoritos/Compras e porções rápidas (50/100/150/200 g) com macros ao vivo.
5.7 `Plano & Lista` mostra o plano semanal e a lista de compras derivada.

## R6 Estudos (telas 16–18)
6.1 O hub mostra cartões a revisar hoje com `Revisar`, cronômetro (Pomodoro 25/5 configurável) com `Pausar` e `Concluir`, e matérias com peso e percentual.
6.2 Revisão SM-2: pergunta, resposta, e 4 notas (Errei, Difícil, Bom, Fácil) com o próximo intervalo exibido no botão.
6.3 O intervalo segue SM-2 e é calculado localmente.
6.4 `+ Matéria` cria matéria com peso. `[INFERIDO]` Telas 15 e 17 (não enviadas) cobrem detalhe de matéria e criação/edição de cartões.

## R7 Sono e prontidão (tela 19)
7.1 Mostra dívida atual (min), quanto dormir no horário-alvo recupera, média de 7 dias, meta, e gráfico de 7 dias (verde ≥ meta, vermelho abaixo).
7.2 `+ Registrar` insere sono manualmente. A integração Atalhos do iPhone envia sono via `sleep-intake` com URL assinada.
7.3 A dívida alimenta Home, Treino e notificações.

## R8 Progresso (tela 21)
8.1 Projeção de peso (atual → alvo, ritmo kg/sem) com rótulo "Simulação semanal — não é previsão clínica".
8.2 Balanço diário: ingerido vs queima estimada (MET).
8.3 Atividades de hoje com link para o detalhe. `+ Peso` registra pesagem.

## R9 Agenda iCal (tela 20)
9.1 Faixa semanal, lista do dia com horário, título, origem (iCal externo somente leitura, Local, Planejador PYRE) e etiqueta "Bloqueio de tempo".
9.2 Feed iCal ligado/desligado, com última sincronização. A busca do feed passa por `ical-proxy`.
9.3 Eventos recorrentes são expandidos localmente. Bloqueios de tempo são entrada do replanejamento.
9.4 `+ Novo` cria evento local.

## R10 Busca global (tela 22)
10.1 Busca instantânea local com resultados agrupados: Fichas de treino, Refeições & TACO, Matérias & cartões, Eventos da agenda. Tolerante a prefixo e acentos. Funciona offline.

## R11 Perfil e sistema (tela 23)
11.1 Estado de sincronização com `Sincronizar` e `Exportar .json`.
11.2 Ligar/desligar módulos: Treino, Dieta & TACO, Estudos SM-2, Sono & Prontidão, Agenda iCal. Módulo desligado some da navegação e do replanejamento.
11.3 Janelas protegidas: Trabalho/Aula, Janela de Treino, Alvo de dormir.
11.4 Metas diárias (kcal, proteína, água), Tokens & Atalhos (`widget-now`, `sleep-intake`) com `token-issue`, Notificações Web Push com teto diário (padrão 4), `Sair da conta`.

## R12 Superfícies externas (tela 24)
12.1 `widget-now` devolve o Bloco Agora para widget/atalho via token. Conteúdo: título, horário, prontidão, ajuste de carga.
12.2 `send-push` envia Web Push (Bloco Agora, Sono) respeitando o teto diário. `push-key` expõe a chave pública VAPID.

## R13 Offline e sincronização
13.1 Toda escrita grava no SQLite e entra numa fila de sync. A UI nunca espera a rede.
13.2 Ao reconectar, a fila é enviada ao Supabase em ordem, com idempotência por id de operação.
13.3 Conflitos: última escrita por registro, exceto logs imutáveis (sessões, refeições, sono), que só se acrescentam.
13.4 Autenticação via Supabase Auth (Apple, Google, e-mail). RLS por `user_id` em todas as tabelas.

## R14 Design system
14.1 Tema OLED: fundo `#0A0A0A`, superfície `#141414`/`#121212` com borda `1px #242424`, acento `#E10600`, destaque `#B90B14`, ação primária `#FFFFFF` com texto `#000000`.
14.2 Inter, com `tabular-nums` em relógios, cargas, kcal, macros e contadores.
14.3 Símbolo P e wordmark PYRE conforme brandbook: mínimo 96 px (assinatura) e 24 px (P), sem distorcer, sem sombra difusa, sem contorno externo.
14.4 Expo Web renderiza dentro de um shell centralizado: `max-width: 430px`, proporção 9:16, fundo externo `#050505`, borda sutil.

## R15 Qualidade
15.1 Cada motor de `src/engines/` é função pura, sem I/O, com testes unitários cobrindo casos de borda.
15.2 Strings de UI em pt-BR, sem exclamações.
15.3 Acessibilidade: alvos de toque ≥ 44 px, contraste AA, rótulos para leitores de tela.
