# Sono e recuperação — Design

**Estado:** desenho lógico para integração. Preserva `pyre-core` e não certifica fórmulas ou integrações de saúde.

## 1. Arquitetura

- `engines/sono`: intervalos, dia de referência, cobertura, dívida, regularidade, recuperação e invalidação derivada; funções puras.
- `state/sono`: episódios, metas versionadas, check-ins, fontes, snapshots e fila offline.
- `integration/health`: adaptadores opcionais para HealthKit/Health Connect/wearables, com escopo e procedência.
- `ui/sono`: registro, histórico, meta/rotina, check-in, explicação de indicador e gráficos acessíveis.
- Consumidores (`AGO`, `TRE`, `PRO`) recebem `SleepIndicatorSnapshot` versionado, não acesso irrestrito às tabelas.

## 2. Rotas e estados lógicos

| Fluxo | Rota lógica | Estados |
|---|---|---|
| Resumo/histórico | `/sono`, `/sono/historico` | vazio, dados insuficientes, carregando, erro, offline |
| Registro/edição | `/sono/registro/[id]` | intervalo inválido, sobreposição, revisão, salvo |
| Meta/rotina | `/sono/meta`, `/sono/rotina` | meta versionada, turno, horário silencioso, pausado |
| Check-in | `/sono/check-in` | energia opcional, fatores, pulado, concluído |
| Fontes/explicação | `/sono/fontes`, `/sono/indicador/[id]` | permissão negada, conflito, cobertura, fórmula/versão |

## 3. Modelo conceitual

| Entidade | Campos essenciais |
|---|---|
| `sleep_episodes` | `id`, `user_id`, `start_at`, `end_at`, `start_timezone`, `end_timezone`, `wake_local_date`, `source`, `quality?`, `revision`, `deleted_at?` |
| `sleep_source_links` | episódio, provider, external_id, payload_hash, imported_at, estado de conflito |
| `sleep_targets` | meta_min, horários-alvo, dias/turnos, vigência, versão, regra_divida_json |
| `sleep_checkins` | data de referência, energia percebida, fatores opcionais, nota, revisão |
| `sleep_routines` / `sleep_routine_entries` | configuração, checklist, conclusão, horário silencioso |
| `recovery_snapshots` | período, fórmula/versão, entradas/hash, cobertura, resultado ou `insufficient_data`, explicação |
| `sleep_merge_decisions` | fontes/episódios envolvidos, decisão, autor, revisão, timestamp |

`start_at/end_at` guardam instantes; fusos originais e `wake_local_date` preservam a interpretação. Episódios importados e manuais não são fundidos destrutivamente.

## 4. Regras de cálculo

1. Validar e normalizar intervalos; sobreposição gera conflito antes de qualquer agregação.
2. Atribuir o indicador diário ao dia local de despertar, mantendo o início para auditoria.
3. Calcular cobertura por dias/episódios esperados versus válidos. Ausência não é zero.
4. Calcular duração por intervalo real, menos ajustes explicitamente registrados; múltiplos episódios usam a regra de turno versionada.
5. Calcular dívida/regularidade na janela configurada (padrão herdado de sete dias somente após validação) e guardar entradas/hash/versão.
6. Só produzir recuperação se cobertura e dependências atenderem ao mínimo da regra; senão, `insufficient_data`.
7. Publicar snapshot. Consumidores guardam a versão usada em propostas; nova versão invalida apenas propostas ainda não aplicadas.

Energia percebida e estágios importados permanecem campos separados. Nenhum texto do motor diagnostica ou prescreve tratamento.

## 5. Integrações, offline e conflitos

- Permissões são solicitadas por fonte e escopo; revogação interrompe jobs e mantém histórico conforme escolha.
- Importação guarda ID externo/hash e propõe merge. Dado manual confirmado não é sobrescrito automaticamente.
- Edição/exclusão cria revisão, invalida snapshots e propostas dependentes; não reescreve retrospectivas já compartilhadas sem indicar nova versão.
- Sync usa `op_id`, ordem por episódio e revisão otimista. Dois dispositivos podem produzir episódios sobrepostos; o conflito é resolvido por revisão, não por “último vence” cego.
- Notificações/tela bloqueada usam projeção mínima e respeitam horário silencioso.

## 6. Alternativas e decisões

| Decisão | Alternativas | Escolha e justificativa |
|---|---|---|
| Dia do indicador | A. dia de início; B. dia de despertar; C. dividir entre dois dias | **B para indicadores diários**, com intervalo completo preservado. É a regra mais compreensível para metas noturnas e evita dupla contagem. |
| Dívida | A. média móvel fixa sem versão; B. janela/meta/regra versionadas; C. score de IA | **B**, reproduzível e auditável; o padrão só é ativado após validação dos testes e do legado. |
| Recuperação | A. sempre calcular score; B. baseline determinístico com suficiência; C. inferência causal por LLM | **B**, com `insufficient_data`; C é rejeitada por segurança e explicabilidade. |
| Fontes | A. última importação sobrescreve; B. procedência + merge revisado; C. proibir wearables | **B**, preserva manual e permite deduplicação/revisão. |
| Turnos | A. uma noite por data; B. episódios múltiplos + regra de agregação; C. tratar soneca como noite completa | **B**, necessário para plantões sem perder episódios. |
| Consumidores | A. consultar tabelas de sono diretamente; B. snapshots versionados | **B**, reduz acoplamento e permite invalidar propostas de forma controlada. |

## 7. Segurança e acessibilidade

Dados de sono/energia são sensíveis: minimização, isolamento por usuário, redação em logs e ausência de conteúdo detalhado em notificações bloqueadas. Exportação/compartilhamento usa allowlist e cobertura.

Gráficos têm tabela/resumo; dívida e recuperação informam fórmula, cobertura e limitações em linguagem simples. Registro e metas funcionam com leitor de tela, fonte ampliada, teclado e movimento reduzido.

## 8. Estratégia de testes

- **Puros:** SON-UT-01…08, incluindo 23:30→07:15, DST, múltiplos episódios, cobertura, metas históricas, sobreposição e invalidação.
- **Integração:** CRUD/revisões, importação/deduplicação, sync offline, revogação, snapshots para Hoje/Treino, isolamento e logs.
- **E2E:** manual, check-in/rotina, plantão/viagem, conflito de fontes, dados insuficientes, edição com replanejamento.
- **Não funcionais:** acessibilidade, histórico grande, tela bloqueada, 320–430 px, fonte ampliada e movimento reduzido.
- **Validação de domínio:** exemplos e limites das fórmulas do legado precisam ser revistos antes de qualquer alegação de prontidão clínica ou científica.

## 9. Dependências e limites

Depende de `CTA`, `AGO`, `TRE` e `PRO`. HealthKit/Health Connect/wearables exigem capabilities, permissões e testes por SO. Nenhuma integração, diagnóstico, conformidade clínica ou validação jurídica é presumida.