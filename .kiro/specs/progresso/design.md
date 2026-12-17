# Progresso, insights e gamificação — Design

**Estado:** desenho lógico para integração. Preserva `pyre-core`; a substituição da regra histórica “zero gamificação” precisa ser registrada pelo Codex antes de implementar §20.

## 1. Arquitetura

- `engines/progresso`: agregações, comparação, cobertura, sequência, critérios, cenários e projeções; funções puras e versionadas.
- `state/progresso`: snapshots de leitura, preferências, conquistas, desafios e cards; fila offline.
- `projections/<domínio>`: contratos de leitura versionados publicados por TRE/ALI/SON/EST/TRA/AGO. PRO não consulta tabelas internas arbitrariamente.
- `ui/progresso`: dashboards, gráficos acessíveis, replay, cenários, conquistas e compartilhamento.
- `platform/share`: renderização local de card e allowlist de exportação; nenhuma publicação automática.

## 2. Fluxos e rotas lógicas

| Fluxo | Rota lógica | Estados |
|---|---|---|
| Visão geral | `/progresso`, `/progresso/[domain]` | vazio, parcial, dados insuficientes, erro, offline |
| Métrica/comparação | `/progresso/metrica/[id]`, `/progresso/comparar` | período/unidade/cobertura, sem base equivalente |
| Insights/cenários | `/progresso/insights/[id]`, `/progresso/cenarios/[id]` | amostra insuficiente, hipóteses, incerteza, proposta não aplicada |
| Replay/relatórios | `/progresso/replay/[period]`, `/progresso/relatorio/[id]` | parcial, completo, pausado, exportação pendente |
| Conquistas | `/progresso/sequencias`, `/progresso/conquistas`, `/progresso/desafios` | desativado, opt-in, pausa elegível, revogado, celebração concluída |
| Compartilhar | `/progresso/compartilhar/[id]` | seleção, prévia, privacidade, salvo local, falha de destino |

## 3. Modelo conceitual

| Entidade | Campos essenciais |
|---|---|
| `metric_definitions` | ID, domínio, versão, unidade, dimensões, regra, cobertura mínima, descrição |
| `metric_snapshots` | definição/versão, período, filtros, valor ou `insufficient_data`, cobertura, input_hash, calculado_em |
| `insight_snapshots` | tipo, amostra/período, registros de suporte, limitações, regra/versão, estado |
| `forecast_scenarios` | base_revisions, hipóteses, resultados/incerteza, estado, criado_em |
| `streak_definitions` / `streak_states` | atividade, unidade elegível, regra/versão, dias/pausas, estado atual, última ocorrência |
| `achievement_definitions` | critério/versão, marcos, assets, celebração, ativo |
| `user_achievements` | usuário, definição/versão, period_key, progresso, desbloqueado_em, revogado_em?, chave única |
| `challenge_enrollments` | desafio/versão, opt_in_at, progresso, estado, saiu_em? |
| `share_cards` | métricas/allowlist, visibilidade, storage_ref local?, criado_em, estado |
| `gamification_preferences` | módulo, celebrações, sons, notificações, revisão |

Definições são versionadas e imutáveis após uso. Correções criam nova versão e permitem recalcular/auditar estados anteriores.

## 4. Cálculo e projeções

- Cada domínio publica registros normalizados com `source_revision`, unidade, instante/fuso e cobertura. O contrato não expõe notas, textos ou payloads desnecessários.
- Cálculos pequenos podem ocorrer sob demanda; históricos usam snapshots incrementais por período. Ambos compartilham o mesmo motor e `input_hash` para auditoria.
- Reprocessamento por correção/exclusão invalida apenas partições afetadas e descendentes. Se o resultado mudar uma conquista, grava histórico e emite comunicação factual, sem duplicar celebração.
- Comparações exigem unidade, calendário/fuso e cobertura compatíveis. Caso contrário, retornam `not_comparable`.
- INSIGHTS usa regras descritivas e registros de suporte. Não transforma coocorrência em causalidade. FORECAST mantém hipóteses e incerteza e nunca aplica agenda/metas.

## 5. Sequências, conquistas e compartilhamento

A unidade elegível é declarada por atividade (por exemplo, sessão concluída ou hábito elegível). Pausas planejadas e descanso entram como `excused`, não como falha. Mudança de fuso usa a regra versionada e o dia local de referência da atividade.

`user_achievements` tem unicidade por usuário/definição/versão/período. Reprocessar não duplica. Revogação por correção preserva a trilha; não apaga evidência de auditoria.

**Decisão proposta para resolver o conflito:** na migração do `pyre-core`, a camada visual de gamificação começa desativada até opt-in. Indicadores objetivos e histórico continuam. Após ativar, critérios podem calcular progresso, mas notificações/celebrações seguem preferências. Essa decisão precisa ser integrada pelo Codex.

O card é renderizado localmente a partir de allowlist. Nome, localização, peso, calorias, fotos e outros dados sensíveis começam desmarcados; EXIF/metadados desnecessários são removidos. Cancelar ou falhar no destino não envia dados.

## 6. Alternativas e decisões

| Decisão | Alternativas | Escolha e justificativa |
|---|---|---|
| Agregação | A. sempre consultar todos os domínios; B. snapshots incrementais; C. híbrido com motor único | **C**, mantém desempenho e permite auditoria/reprocessamento sem duplicar fórmulas. |
| Acoplamento | A. SQL direto em todas as tabelas; B. contratos de leitura versionados | **B**, reduz quebra entre domínios e exposição de dados. |
| Gamificação | A. ligada por padrão; B. opt-in na migração; C. remover apesar dos frames/brief recente | **B**, preserva o histórico do core e atende à natureza opcional de §20. |
| Compartilhamento | A. upload automático para servidor; B. imagem local com allowlist; C. compartilhar dados brutos | **B**, minimiza exposição e funciona offline. |
| Insights/cenários | A. regras descritivas versionadas; B. LLM livre para explicar/prever; C. não oferecer | **A como baseline**. B só pode redigir sobre agregados aprovados, com incerteza e sem escrita; C ignora frames recentes. |
| Conquistas | A. cálculo mutável sem versão; B. definições versionadas e idempotentes; C. contadores apenas no cliente | **B**, necessário para sync, correções e confiança. |

## 7. Segurança e acessibilidade

Dados de saúde, peso e relações entre módulos são minimizados. Compartilhamento usa allowlist e remoção de metadados; logs não carregam séries ou valores. Acesso remoto deriva o usuário da sessão e respeita módulos/consentimentos.

Gráficos/replay/cards possuem alternativa textual, tabela quando apropriado, foco visível, contraste AA, texto ampliado e pausa/controle de animação. Movimento reduzido substitui contagens/celebrações por estados estáticos equivalentes.

## 8. Estratégia de testes

- **Puros:** PRO-UT-01…08 com cobertura, períodos, unidades, sequências/pausas/fuso, critérios, cenários e allowlist.
- **Integração:** projeções dos domínios, recálculo por correção/exclusão, sync offline, opt-in/desativação, metadados de imagem e isolamento.
- **E2E:** dashboard/períodos, gráfico acessível, poucos registros, replay, card/privacidade, sequência/pausa, conquistas/desafios e cenários.
- **Regressão:** snapshots dourados por versão de definição; mudanças de fórmula exigem nova versão e comparação explícita.
- **Não funcionais:** desempenho de agregações/replay, 320–430 px, fonte ampliada, leitor de tela, movimento reduzido e inspeção de exports/logs.

## 9. Dependências e limites

Consome contratos de todos os domínios e deve tolerar dados ausentes de módulos desativados. A decisão de gamificação, fórmulas de insight e readiness visual/jurídica precisam de integração. Nenhuma métrica, causalidade, conquista ou teste executado é presumido.