# Treino e esportes — Design

**Estado:** desenho lógico para integração. Preserva motores/telas existentes e não certifica integrações nativas.

## 1. Arquitetura

- `engines/treino`: rotação, métricas, recordes, substituição, compactação, tempo e schemas por modalidade; sem I/O.
- `state/treino`: fichas, sessões, séries, snapshots e recuperação de player; SQLite/transações e fila offline.
- `ui/treino`: biblioteca, editor, player, resumo, comparação e contextos T01–T08.
- `integration/fitness`: adaptadores de HealthKit/Health Connect/Strava/arquivos, todos opcionais, com procedência e deduplicação.
- `platform/live`: widgets, notificações e Live Activities como projeções da sessão real; nenhuma animação/tela simulada conta como integração.

A sessão ativa é um agregado transacional. A UI envia comandos; o motor devolve novos valores derivados. O player não depende de rede.

## 2. Fluxos e rotas lógicas

| Fluxo | Rota lógica | Estados |
|---|---|---|
| Hub/ficha | `/treino`, `/treino/ficha/[id]`, `/treino/biblioteca` | vazio, rotação calculada, ficha inválida, offline |
| Execução | `/treino/sessao/[id]`, `/treino/sessao/[id]/descanso` | preparando, ativa, pausada, background, interrompida, finalizando |
| Resumo/histórico | `/treino/resumo/[id]`, `/treino/historico`, `/treino/comparar` | parcial, completo, sem base, dados ausentes |
| Adaptação | `/treino/adaptar/[sessionId]` | substituto, compacto, prontidão, diff, conflito de revisão |
| Modalidades/mídia | `/treino/modalidade/[type]`, `/treino/fotos` | GPS/sensor negado, sem mídia confiável, foto privada |

## 3. Modelo conceitual

| Entidade | Campos essenciais |
|---|---|
| `workout_plans` / `plan_exercises` | ficha, modalidade, ordem, séries-alvo, reps/duração, carga/PC, descanso, circuito/supersérie, revisão |
| `exercise_catalog` / `exercise_variants` | nome, padrão de movimento, músculos, equipamento, unidade, instruções, `media_key?`, `media_confidence`, fonte |
| `workout_sessions` | `id`, `user_id`, `plan_id?`, `modality`, `started_at`, `ended_at?`, `state`, `timezone`, `pause_intervals_json`, `source`, `revision` |
| `set_logs` | sessão/exercício/ordem, tipo de série, carga/reps/duração/distância, RPE opcional, estado, `completed_at`, `op_id`, revisão |
| `sport_metric_samples` | sessão, schema/version da modalidade, métricas validadas, unidade, fonte, timestamp |
| `session_metrics_snapshots` | sessão, versão do motor, duração, volume, pace etc., cobertura e hash de entrada |
| `personal_records` | usuário, exercício/variação/modalidade, tipo, valor/unidade, sessão de origem, regra/versão |
| `workout_adaptations` | sessão, tipo, motivo, base_revision, diff, inverso, estado, regra/versão |
| `external_workout_links` | fonte, ID externo, hash, sessão local, estado de conflito |
| `progress_media` | dono, storage_ref privado, tipo, captured_at, consentimento, estado de exclusão |

`sport_metric_samples.metrics_json` é validado por schema versionado de cada modalidade. Isso permite campos diferentes sem transformar toda consulta em EAV genérico.

## 4. Tempo, métricas e player

- A sessão guarda timestamps de início/pausas/fim e o último instante monotônico conhecido apenas para reconciliar o processo atual. Após reinício, usa os instants persistidos e marca incerteza quando necessário.
- Comandos: `StartSession`, `CompleteSet`, `PauseSession`, `ResumeSession`, `SkipExercise`, `FinishSession`, `SavePartial`, `DiscardSession`, todos com `command_id`.
- `sessionMetrics` calcula duração ativa, volume, séries e deltas; snapshots guardam `engine_version` e `input_hash`.
- Recordes só são emitidos para contextos comparáveis e apontam para a série/sessão de origem.
- Finalização com pendências retorna `requires_confirmation`; nunca converte pendência em concluída.
- `keep-awake`, haptics e anúncios são efeitos de plataforma desacoplados do registro. Falha de haptics não impede concluir série.

## 5. Adaptação e modalidades

- `loadAdjust` recebe ficha/sessão, prontidão e regra; devolve diff por exercício. Aplicar cria revisão de sessão ou nova ficha somente por comando separado.
- Substituição filtra por padrão de movimento, equipamento disponível e restrições; mostra perda de equivalência quando houver.
- Compactação seleciona blocos por prioridade e calcula nova duração; nunca altera silenciosamente a ficha.
- T01–T08 usam schemas e componentes específicos: força, corrida, ciclismo, natação, futebol, boxe, yoga e caminhada. O registry de modalidade declara campos, unidades, ações, métricas e widget.
- GPS, sensores, HealthKit/Health Connect, Apple Watch e Live Activities são capabilities verificadas em runtime; ausência retorna `unsupported/permission_denied`, não uma simulação.

## 6. Offline, integrações e conflitos

A fila local é a fonte de comandos do player. Sync envia operações em ordem por sessão e `op_id`; o servidor valida titular, schema e idempotência.

- Ficha editada em dois dispositivos: revisão otimista; sessão já iniciada preserva o snapshot da ficha usada.
- Importação externa usa `(provider, external_id)` e, se necessário, hash de início/duração/modalidade para sugerir duplicidade. Não faz merge automático de séries conflitantes.
- Fotos privadas usam storage privado, referência curta e exclusão em duas fases (metadados/objeto), com retry.
- Widgets/live activities recebem projeção mínima e assinada; ações retornam ao mesmo command handler e respeitam idempotência.

## 7. Alternativas e decisões

| Decisão | Alternativas | Escolha e justificativa |
|---|---|---|
| Ficha versus execução | A. editar ficha durante a sessão; B. snapshot/copy-on-write por sessão | **B**, preserva histórico e permite adaptação/desfazer sem corromper o plano. |
| Modalidades | A. tabela/colunas para cada esporte; B. JSON sem schema; C. núcleo comum + extensão tipada/versionada | **C**, mantém consultas comuns e campos contextuais sem duplicação ou perda de validação. |
| Timer | A. contador apenas em memória; B. timestamps persistidos + monotônico para processo; C. depender de push/servidor | **B**, recupera reinício/background e funciona offline; C é inviável para timer essencial. |
| Mídia de exercício | A. pacote local aprovado/versionado; B. remoto sob demanda; C. pose genérica para todos | **A para o núcleo**, B opcional para expansão com cache/licença. C é rejeitada por enganar o movimento. |
| Integrações | A. importar e sobrescrever; B. adaptador com procedência/revisão; C. bloquear qualquer fonte | **B**, preserva dados manuais e deduplica sem presumir que o wearable está correto. |
| Cálculo | A. motor puro + snapshots; B. cálculo na UI; C. IA para estimar volume/recorde | **A**; B duplica regras e C não é apropriado para aritmética objetiva. |

## 8. Segurança e acessibilidade

Consultas/mutações usam o titular da sessão. Fotos e métricas não entram em analytics. URLs privadas são curtas e não registradas. Widgets ocultam exercício/matéria na tela bloqueada por padrão (X83).

Player: botões grandes, labels de carga/reps/descanso, anúncio de mudança de série sem fala excessiva, foco estável, contraste AA, texto ampliado e alternativa para gesto. Movimento reduzido desativa transições/celebrações não essenciais.

## 9. Estratégia de testes

- **Puros:** TRE-UT-01…08 com tabelas de unidades, séries inválidas, recordes, pausas, reinício, substituição, compactação e modalidades.
- **Integração:** snapshot de ficha, restauração do player, fila offline, deduplicação, revisão de séries, fotos privadas e isolamento entre usuários.
- **E2E:** criar/executar ficha; academia lotada; treino compacto; interrupção; corrida por intervalos; comparação/recordes; mídia privada.
- **Plataforma:** background/bloqueio/reinício, keep-awake, notificações, widgets/live activities apenas onde disponíveis; registrar dispositivo/SO e limitações.
- **Não funcionais:** acessibilidade, histórico grande, 320–430 px, fonte ampliada, movimento reduzido e inspeção de storage/logs.

## 10. Dependências e limites

Depende de `CTA`, `AGO`, `SON` e `PRO`. Não se instala biblioteca, não se contrata visão/wearable e não se declara suporte nativo sem verificação. A revisão Gemini dos frames e dos estados implementados é uma etapa futura separada.