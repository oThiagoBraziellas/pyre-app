# Agenda e organização — Requisitos

**Domínio:** §17.2 · **Prefixo:** `AGO` · **Estado:** especificado; implementação e testes de runtime não verificados nesta rodada.

## 1. Objetivo e fontes

Responder “o que eu faço agora?”, organizar as 24 horas e permitir replanejar mudanças de forma explícita, determinística e reversível, sem perder eventos fixos, sono ou dados offline.

- Brief: §13, §16, §17.2, §18–§21, §23–§28.
- Frames primários: C31–C34; P26–P32, P41–P48, P56, P70, P74–P76; X02–X14, X23–X25, X29–X32, X71–X72, X78, X82–X85, X90, X94–X96.
- Contextos: T20, T27–T32 e, quando associados a horários, T17–T24.
- Legado preservado: `pyre-core` R2, R3, R9, R12–R15.

Um frame representa uma proposta de interface, não prova de motor ou persistência. Frames de replanejamento não substituem requisitos de recorrência, dependências, fuso e concorrência.

## 2. Atores

- **Titular:** cria, edita, conclui, move e desfaz atividades.
- **Motor de agenda:** calcula ocorrências, janelas, conflitos e propostas sem I/O.
- **Fonte externa:** calendário autorizado, somente leitura até que uma escrita seja explicitamente suportada.
- **PYRE NOW/ADAPT/MODO CAOS:** propõe a próxima ação ou cenário, mas nunca aplica mutação sem comando autorizado.

## 3. Requisitos funcionais

| ID | Requisito (EARS) | Fonte | Prioridade |
|---|---|---|---|
| AGO-010 | O sistema deve oferecer visões diária, semanal e mensal com data, fuso, eventos, tarefas, hábitos, blocos e origem claramente distinguíveis. | C33; P41–P42 | Must |
| AGO-020 | O sistema deve criar e editar eventos com título, início/fim, fuso, local, lembretes, recorrência, prioridade, flexibilidade e proteção contra horários inválidos. | C34; P43 | Must |
| AGO-030 | O sistema deve criar tarefas e subtarefas com prazo, estimativa, prioridade, estado, dependências e conclusão independente ou agregada conforme regra explícita. | P44; T32 | Must |
| AGO-040 | O sistema deve criar hábitos com frequência, dias elegíveis, meta, pausas planejadas e histórico, sem transformar descanso autorizado em falha. | P45; P70 | Must |
| AGO-050 | O sistema deve suportar bloqueios de tempo, reuniões, compromissos, deslocamentos e templates de rotina como entradas distintas e reutilizáveis. | C33–C34; T20; §17.2 | Must |
| AGO-060 | Quando uma recorrência atravessar mudança de fuso, virada de dia ou horário de verão aplicável, o sistema deve materializar ocorrências com regra e fuso explícitos, sem duplicar ou perder instâncias. | P42–P43; X14 | Must |
| AGO-070 | O sistema deve importar calendários autorizados, preservar identificador externo e origem, deduplicar recorrências e manter o feed externo somente leitura no app. | P41–P43; core R9 | Must |
| AGO-080 | O sistema deve calcular conflitos entre duração, deslocamento, eventos fixos, prioridades, dependências, janelas protegidas e sono. | C32; P46–P47; X07 | Must |
| AGO-090 | Ao detectar atraso ou conflito, o sistema deve produzir proposta determinística `Antes → Novo`, incluindo itens não alocados e motivo, sem aplicar antes de confirmação. | C32; P46–P48; X07–X09 | Must |
| AGO-100 | O usuário deve poder aceitar tudo, editar a proposta por item, recusar ou cancelar; após aplicar, deve existir desfazer que restaure o estado anterior completo. | P47–P48; X09 | Must |
| AGO-110 | Se nenhuma janela couber, o sistema deve explicar o motivo e oferecer alternativas como adiar, reduzir com confirmação ou manter pendente; nunca mover silenciosamente evento fixo. | X08 | Must |
| AGO-120 | O PYRE NOW deve ordenar a próxima ação por janela, prioridade, dependências, contexto e regras pessoais, apresentando motivo e dados insuficientes quando aplicável. | X02–X03; X24 | Must |
| AGO-130 | O MODO CAOS deve simplificar a visão para essenciais e horários protegidos, mostrar antes/depois e permitir sair do modo sem perder itens ocultados. | X05–X06 | Should |
| AGO-140 | O sistema deve permitir editar a ordem, densidade e módulos de Hoje e restaurar o padrão, preservando dados e preferências por conta. | C31; X85 | Must |
| AGO-150 | A Home deve variar por período, primeiro acesso, retorno, dia livre/cheio, treino/descanso, prova, viagem e interrupção sem exibir métricas inventadas. | C31; P26–P32; X03–X04; X94–X96 | Must |
| AGO-160 | O sistema deve oferecer busca global local com resultados agrupados por tipo, tolerância a acentos/prefixo, deep link e funcionamento offline. | C54; P80; core R10 | Should |
| AGO-170 | O sistema deve oferecer templates de rotina aplicáveis a intervalo de datas, com prévia de conflitos e desfazer da aplicação inteira. | §17.2, lacuna de frame dedicada | Should |
| AGO-180 | O sistema deve manter histórico de automações e mudanças aplicadas por regra, identificando autor, comando, itens e possibilidade de reversão. | X23–X25 | Must |
| AGO-190 | Toda leitura/escrita de agenda deve funcionar offline; integrações que exigem rede devem indicar seu estado sem bloquear eventos locais. | C58; core R13 | Must |
| AGO-200 | O sistema deve suportar deep links de Hoje, evento, tarefa, hábito, replanejamento e retorno previsível sem perder rolagem ou contexto. | §13; C31–C34 | Must |

## 4. Regras de negócio

- **AGO-RN-01 — Determinismo:** com a mesma entrada, versão de regras, `now` e fundo injetados, o plano e a ordenação dos desempates são idênticos.
- **AGO-RN-02 — Instante e intenção:** eventos guardam instante UTC, fuso IANA de origem e, quando relevante, horário local pretendido. Viagem não reescreve histórico.
- **AGO-RN-03 — Fixos primeiro:** eventos externos fixos, compromissos protegidos e sono mínimo não são movidos para caber uma sugestão.
- **AGO-RN-04 — Proposta separada:** `PlanProposal` não altera `Event`, `Task`, `Habit` ou `PlanBlock` até `ApplyProposal`; aplica em transação única e guarda `inverse_patch`.
- **AGO-RN-05 — Idempotência:** comandos repetidos com a mesma chave não duplicam ocorrência, conclusão, proposta ou notificação.
- **AGO-RN-06 — Concorrência:** se qualquer item mudou após a prévia, a proposta fica obsoleta e deve ser recalculada; aplicar uma versão velha é rejeitado.
- **AGO-RN-07 — Concluir ≠ apagar:** conclusão e exclusão são operações distintas; subtarefas preservam histórico quando a tarefa pai muda.
- **AGO-RN-08 — Descanso legítimo:** pausas de hábito e dias de descanso planejados não quebram sequência nem são tratados como inadimplência.
- **AGO-RN-09 — Sem causalidade inventada:** textos de NOW/ADAPT explicam os dados usados e não alegam prever comportamento ou saúde.

## 5. Estados alternativos e falhas

| ID | Cenário | Resultado obrigatório |
|---|---|---|
| AGO-E-01 | Evento termina depois do previsto | Recalcular somente a partir do estado real, mostrar impacto em treino/refeição/estudo/sono e permitir editar/recusar/desfazer. |
| AGO-E-02 | Nenhuma janela disponível | Manter itens pendentes, explicar restrições e oferecer adiamento ou redução opcional, sem sobreposição oculta. |
| AGO-E-03 | Dois dispositivos editam o mesmo item | Detectar versão, preservar ambas as revisões para escolha quando necessário e nunca aplicar patch sobre estado desconhecido. |
| AGO-E-04 | Feed iCal fora do ar ou duplicado | Manter última cópia identificada, informar última sync e deduplicar sem apagar eventos locais. |
| AGO-E-05 | Mudança de fuso/viagem | Explicar quais ocorrências seguem o instante e quais seguem o horário local pretendido; preservar o histórico. |
| AGO-E-06 | Tarefa recorrente concluída duas vezes | Uma única conclusão por ocorrência e chave idempotente; desfazer restaura a ocorrência correta. |
| AGO-E-07 | Exclusão de item com dependências | Mostrar dependentes e exigir escolha entre religar, manter bloqueado ou cancelar; não apagar em cascata sem aviso. |
| AGO-E-08 | Dia vazio ou modelo sem dados (X12) | Oferecer criação/modelo útil sem preencher a agenda com compromissos fictícios apresentados como reais. |
| AGO-E-09 | Toque repetido em aplicar/desfazer | Um único lote e um único inverso; controles ficam indisponíveis durante a transação curta. |
| AGO-E-10 | Reinício durante sync ou replanejamento | Retomar de estado transacional consistente; proposta não aplicada não vira mudança após reiniciar. |

## 6. Requisitos não funcionais

- **AGO-NFR-01:** cálculos de ocorrências, conflito e replanejamento são funções puras, com `now`/fundo injetados e testes de tabela.
- **AGO-NFR-02:** listas e calendário usam virtualização/paginação; a interação primária não espera rede e metas de fluidez seguem §25.
- **AGO-NFR-03:** semana/mês, gráficos e estados possuem alternativa textual; não dependem apenas de cor; navegação por leitor de tela anuncia data e mudanças.
- **AGO-NFR-04:** todo patch aplicado é transacional, auditável, idempotente e limitado ao `user_id` da sessão.
- **AGO-NFR-05:** títulos e dados de eventos externos não entram em logs de analytics; exportação respeita escopo.
- **AGO-NFR-06:** layouts funcionam em 320–430 px, textos longos, teclado, fonte ampliada e movimento reduzido.

## 7. Critérios de aceite

| ID | Critério verificável | Requisitos | Frames |
|---|---|---|---|
| AGO-AC-01 | Dadas visões dia/semana/mês, os mesmos eventos e estados aparecem sem duplicação e com origem/fuso corretos. | AGO-010/060/070 | C33; P41–P42 |
| AGO-AC-02 | Dada recorrência e exceção, ao editar uma ocorrência, o sistema pergunta o escopo e preserva as demais. | AGO-020/060 | P43 |
| AGO-AC-03 | Dadas subtarefas e dependências, uma tarefa bloqueada não é sugerida como executável antes de sua predecessora. | AGO-030; AGO-120 | P44 |
| AGO-AC-04 | Dada reunião atrasada 40 min, ao solicitar ADAPT, o diff mostra cada mudança, os não alocados e nenhum fixo movido. | AGO-080/090; RN-03 | C32; X07 |
| AGO-AC-05 | Dada proposta, ao cancelar nada muda; ao aplicar e desfazer, todos os campos retornam ao estado anterior. | AGO-100; RN-04 | P47–P48 |
| AGO-AC-06 | Dada ausência de janela, o sistema não cria sobreposição e apresenta alternativas recuperáveis. | AGO-110 | X08 |
| AGO-AC-07 | Dada mesma entrada e versão de regra, NOW/ADAPT retorna a mesma proposta e explica os fatores usados. | AGO-RN-01/09 | X02–X07 |
| AGO-AC-08 | Dado MODO CAOS, somente essenciais/protegidos ficam em foco e sair do modo restaura todos os itens. | AGO-130 | X05–X06 |
| AGO-AC-09 | Dados dois dispositivos concorrentes, uma proposta obsoleta não sobrescreve a revisão mais nova. | AGO-RN-06 | C32; X23 |
| AGO-AC-10 | Dada viagem/fuso, as ocorrências seguem a política escolhida e nenhuma instância é duplicada. | AGO-060; AGO-E-05 | X14 |
| AGO-AC-11 | Em modo avião, criar/editar/concluir agenda e consultar Hoje continuam; ao reconectar, a fila não duplica. | AGO-190 | C58 |
| AGO-AC-12 | Com leitor de tela e texto ampliado, calendário, diff e ações de desfazer são operáveis por teclado/toque e anunciados. | AGO-NFR-03/06 | C31–C34; P46–P48 |

## 8. Rastreabilidade de testes

- **Unitários:** AGO-UT-01 expansão de recorrência/exceções; AGO-UT-02 fusos e virada de dia; AGO-UT-03 janelas livres/deslocamentos; AGO-UT-04 conflitos/dependências; AGO-UT-05 ordenação determinística NOW; AGO-UT-06 proposta/inverso; AGO-UT-07 hábitos e pausas.
- **Integração:** AGO-IT-01 importação iCal/deduplicação; AGO-IT-02 aplicação transacional e desfazer; AGO-IT-03 concorrência entre dispositivos; AGO-IT-04 fila offline idempotente; AGO-IT-05 isolamento por usuário; AGO-IT-06 histórico de automações.
- **Componente/E2E:** AGO-E2E-01 CRUD evento/tarefa/hábito; AGO-E2E-02 atraso de 40 min; AGO-E2E-03 sem janela; AGO-E2E-04 template de rotina; AGO-E2E-05 MODO CAOS; AGO-E2E-06 deep link e restauração.
- **Não funcionais:** AGO-NFT-01 acessibilidade; AGO-NFT-02 desempenho com agenda volumosa; AGO-NFT-03 larguras/teclado/fonte/movimento; AGO-NFT-04 inspeção de logs/exportação.

## 9. Dependências e limites

Depende de `CTA` para conta/preferências, `TRE`, `ALI`, `SON`, `EST` e `TRA` para blocos especializados, e dos contratos de sync de `pyre-core`. A proposta de cinco destinos e o antigo mapa de oito destinos (P86) são alternativas de navegação; Codex integra a decisão. Nenhuma tela de referência é tratada como autorização para escrita em calendário externo.