# Agenda e organização — Design

**Estado:** desenho lógico para integração. Preserva `pyre-core` e não declara implementação ou navegação final.

## 1. Arquitetura

O domínio usa uma única linha do tempo composta por especializações, não cópias independentes por módulo.

- `engines/agenda`: expansão de recorrência, janelas, conflitos, ordenação NOW e proposta ADAPT; funções puras, com `now`, fuso e regras injetados.
- `state/agenda`: repositórios SQLite, transações, revisões, propostas/inversos e fila de sync.
- `integration/calendar`: importação read-only de iCal/calendários autorizados, com deduplicação e estado da fonte.
- `ui/agenda`: dia/semana/mês, editores, diff e Hoje; nunca calcula conflito no componente.
- `TRE/ALI/SON/EST/TRA` publicam blocos por contratos versionados; não escrevem diretamente nas tabelas uns dos outros.

A proposta inicial de cinco destinos (`Hoje`, `Agenda`, `Treino`, `Alimentação`, `Mais`), os cinco destinos antigos do core e os oito de P86 são alternativas de navegação. Os identificadores de rota abaixo independem da decisão do Codex.

## 2. Fluxos e rotas lógicas

| Fluxo | Rota lógica | Resultado |
|---|---|---|
| Hoje | `/hoje`, `/hoje/editar` | Próxima ação explicável, módulos personalizados e estados contextuais. |
| Agenda | `/agenda`, com `view=day/week/month` e `date` | Mesma fonte para todas as visões, preservando filtro/rolagem. |
| Evento/tarefa/hábito | `/agenda/evento/[id]`, `/agenda/tarefa/[id]`, `/habitos/[id]` | CRUD, recorrência, dependências, lembretes e retorno. |
| Replanejamento | `/replanejar?proposalId=` | Diff por item, não alocados, aplicar/editar/recusar/desfazer. |
| Rotina/automação | `/rotina/templates`, `/automacoes/[id]` | Prévia de aplicação e histórico com autor/comando. |
| Busca | `/busca` | Resultados locais agrupados e deep links. |

## 3. Modelo conceitual

| Entidade | Campos essenciais |
|---|---|
| `events` | `id`, `user_id`, `kind`, `title`, `start_at`, `end_at`, `timezone`, `local_time_intent?`, `location?`, `is_fixed`, `priority`, `revision`, `deleted_at?` |
| `recurrence_rules` | `id`, `event_id`, `rrule`, `timezone`, `until?`, `version` |
| `recurrence_exceptions` | `rule_id`, `occurrence_key`, `action`, `replacement_event_id?`, `revision` |
| `tasks` | `id`, `user_id`, `parent_id?`, `title`, `due_at?`, `estimate_min`, `priority`, `state`, `revision` |
| `task_dependencies` | `task_id`, `depends_on_task_id`, `type`, `revision` |
| `habits` / `habit_entries` | frequência/dias elegíveis/pausas; ocorrência, estado, timestamp e chave idempotente |
| `plan_blocks` | `id`, `user_id`, `source_type`, `source_id`, `window`, `estimate_min`, `protected`, `state`, `revision` |
| `calendar_sources` / `external_event_links` | fonte, escopo, última sync, ETag/cursor, ID externo e hash de conteúdo |
| `plan_proposals` | `id`, `user_id`, `base_revisions_json`, `input_hash`, `rule_version`, `changes_json`, `inverse_json`, `unplaced_json`, `state`, `expires_at` |
| `automation_runs` | `id`, `user_id`, `rule_id`, `command_id`, `input_hash`, `result`, `created_at`, `undone_at?` |

Toda linha de usuário possui `updated_at`, `deleted_at`, `op_id` e isolamento por `user_id`. Datas são validadas como intervalos; `start_at < end_at` salvo duração zero explicitamente suportada.

## 4. Motores

### 4.1 Recorrência e fuso

- A regra e o fuso são a fonte; ocorrências são materializadas apenas em janelas consultadas e invalidadas por revisão.
- Cada ocorrência tem `occurrence_key` estável. Exceções são aplicadas depois da expansão.
- Não se implementa aritmética de fuso com offset fixo. A implementação deve usar a biblioteca de tempo já aprovada no projeto ou uma decisão registrada, com base IANA e testes de DST.
- Evento por instante e compromisso por horário local pretendido são tipos distintos; a UI explica o efeito de viagem.

### 4.2 Janelas e conflitos

1. Reunir ocorrências, tarefas elegíveis, blocos, deslocamentos, janelas protegidas e metas de sono.
2. Normalizar intervalos no fuso de avaliação, preservando a regra de cada item.
3. Calcular capacidade e conflitos com intervalos semiabertos `[início, fim)` para evitar falso conflito em fronteiras.
4. Ordenar por: fixos/protegidos → dependências → prioridade explícita → prazo → regra pessoal → desempate estável por ID.
5. Produzir proposta e não alocados; nunca mutar a agenda durante o cálculo.

### 4.3 NOW, ADAPT e MODO CAOS

- `NOW` retorna candidato, fatores, cobertura e motivo. Sem candidato válido, retorna vazio explicado.
- `ADAPT` recebe snapshot e revisões; calcula `changes`, `unplaced` e `inverse_patch`.
- Aplicação exige `base_revisions` iguais às atuais, transação única e chave idempotente. Se houver divergência, a proposta expira e é recalculada.
- `MODO CAOS` é uma projeção/filtro com conjunto de essenciais e protegidos; não exclui nem conclui itens ocultados.
- Mesma entrada + `rule_version` + `now` produz o mesmo `input_hash` e a mesma proposta.

## 5. Offline, sync e conflitos

- CRUD local nunca espera rede. Fila usa `op_id`, ordem por agregado e retry com backoff.
- Eventos externos são read-only no app; a fonte e o ID externo controlam deduplicação.
- Entidades editáveis usam revisão otimista. Conflito de campos independentes pode ser mesclado; mudança de horário/recorrência exige escolha ou nova proposta.
- Logs de conclusão/hábito são append-only e idempotentes por ocorrência/chave.
- Aplicação de proposta e seu inverso são operações atômicas. Sync interrompido não aplica metade do lote.
- Exclusão de item com dependências não cascateia silenciosamente; o comando retorna dependentes para decisão.

## 6. Alternativas e decisões

| Decisão | Alternativas | Escolha e justificativa |
|---|---|---|
| Recorrência | A. todas as ocorrências materializadas; B. expansão sempre dinâmica; C. regra + materialização por janela com exceções | **C**, equilibra consulta, exceções e séries longas; exige invalidação por revisão. |
| Replanejamento | A. heurística determinística; B. solver de restrições desde o início; C. IA generativa decidindo horários | **A inicialmente**, com contrato que permite B se os testes mostrarem necessidade. C é rejeitada para cálculo objetivo e mutação direta. |
| Aplicação da proposta | A. atualizar cada item na UI; B. patch/inverso transacional versionado; C. regravar toda a agenda | **B**, permite diff, atomicidade, concorrência e desfazer sem apagar dados alheios. |
| Calendário externo | A. somente leitura; B. escrita bidirecional imediata; C. espelho sem origem | **A nesta fase**. B exige escopos, resolução de conflitos e aprovação; C perde procedência. |
| Home | A. layout fixo; B. regras contextuais sem personalização; C. regras + preferências explícitas | **C**, com fallback seguro e sem métricas inventadas. |
| Tarefas/projetos | A. entidade única genérica para tudo; B. entidades específicas compartilhando timeline | **B**, evita que campos de reunião/hábito contaminem tarefas e vice-versa. |

## 7. Segurança, acessibilidade e observabilidade

- Consultas e patches derivam `user_id` da sessão; URLs de feeds e tokens ficam fora de logs.
- Eventos privados aparecem em widgets/compartilhamento somente por allowlist de `CTA/PRO`.
- Calendário e diff anunciam data, horário e mudanças; foco não salta ao aplicar/desfazer.
- Métricas técnicas: latência do cálculo, tamanho da janela, propostas obsoletas, conflitos de sync e falhas de importação, sem títulos/conteúdo.
- Testes de desempenho usam agenda volumosa e janela limitada; nenhum truncamento silencioso muda o resultado.

## 8. Estratégia de testes

- **Puros:** AGO-UT-01…07, incluindo fronteira de intervalos, RRULE/exceções, DST, fuso, dependências, prioridade e inverso.
- **Integração:** iCal/deduplicação; transação/desfazer; proposta obsoleta; dois dispositivos; fila offline; isolamento; histórico de automações.
- **Componente/E2E:** CRUD, atraso de 40 min, sem janela, template, MODO CAOS, deep link/restauração e troca de conta.
- **Não funcionais:** leitor de tela, teclado, texto ampliado, 320–430 px, movimento reduzido, listas grandes e inspeção de logs.
- **Regressão:** a mesma suíte de regras executa na versão atual do motor e após qualquer mudança de desempate/fórmula.

## 9. Dependências e limites

Depende de `CTA` para conta/preferências e dos contratos de blocos dos demais domínios. Biblioteca de timezone, provedor de calendário e navegação final precisam ser verificados no código real antes da implementação. Nenhuma dependência, compra ou deploy é criado por esta especificação.