# Agenda e organização — Tarefas

## Convenções de execução

Nenhuma tarefa foi executada no REQ-01. Todas começam em **BACKLOG**, sem resultado/evidência. Codex confirma propriedade e integra; executor futuro somente por autorização dele. Kiro valida aceite/QA; Gemini revisa UI quando disponível. Sem subagentes, modelos adicionais ou custos nesta rodada.

**Prioridade:** P0 = contratos/fundação/correção segura; P1 = fluxo essencial; P2 = expansão. **Bloqueio:** dependências pendentes ou propriedade não confirmada. **Próxima ação:** indicada por tarefa; após execução, registrar arquivos/commit, comandos/resultados e limitações reais. Aplica-se o DoD do brief §28.

| ID | Objetivo e resultado esperado | Pri. | Dependências | Escopo de arquivos proposto | Aceite e testes | Estado / próxima ação |
|---|---|---|---|---|---|---|
| AGO-T01 | Definir schemas de eventos, recorrência, tarefas, hábitos, blocos e propostas. Resultado: contratos versionados e invariantes. | P0 | CTA-T01; preservar `pyre-core` | `src/engines/agenda/**`, `src/validation/agenda/**`, testes | AGO-RN-01…09; AGO-UT-01…07; typecheck | BACKLOG · mapear tipos/tabelas reais |
| AGO-T02 | Implementar expansão de recorrência, exceções, fusos e dia de referência. Resultado: ocorrências estáveis sem duplicidade. | P0 | AGO-T01; decisão de biblioteca de tempo verificada | `src/engines/agenda/recurrence*`, `src/engines/agenda/time*`, testes | AGO-020/060; AGO-AC-02/10; AGO-UT-01/02 | BACKLOG · não usar offset fixo |
| AGO-T03 | Implementar repositórios, tarefas/subtarefas/dependências/hábitos e sync offline idempotente. Resultado: CRUD local recuperável. | P0 | AGO-T01/T02; contratos de sync | `src/state/agenda/**`, migrations locais/remotas autorizadas, testes | AGO-030/040/190; AGO-AC-03/11; AGO-IT-04/05 | BACKLOG · coordenar migrations com Codex |
| AGO-T04 | Implementar importação de calendário read-only, deduplicação e estado de fonte. Resultado: eventos externos com procedência. | P1 | AGO-T02/T03; CTA-T05 | `src/integration/calendar/**`, `src/state/agenda/import*`, testes | AGO-070; AGO-E-04; AGO-IT-01 | BACKLOG · nenhum escopo de escrita externo |
| AGO-T05 | Implementar janelas, conflitos, NOW e propostas ADAPT com patch/inverso. Resultado: mesma entrada, mesma proposta; aplicar atômico. | P0 | AGO-T02/T03; contratos TRE/SON/EST/TRA | `src/engines/agenda/free-windows*`, `now*`, `replan*`, `src/state/agenda/proposals*`, testes | AGO-080…120/180; AGO-AC-04…09; AGO-UT-03…07; AGO-IT-02/03/06 | BACKLOG · priorizar testes de concorrência |
| AGO-T06 | Implementar Hoje/Agenda/editores, templates, MODO CAOS, busca e deep links. Resultado: fluxos completos e retorno previsível. | P1 | AGO-T03/T05; decisão de navegação integrada | `src/ui/agenda/**`, `src/app/agenda/**`, `src/app/hoje/**`, rotas relacionadas, testes | AGO-010/050/130…170/200; AGO-E2E-01…06 | BACKLOG · navegação final é do Codex; rotas são lógicas |
| AGO-T07 | Integrar blocos dos demais domínios e histórico de automações sem escrita cruzada direta. Resultado: timeline única e propostas invalidadas por revisão. | P1 | AGO-T05; contratos publicados pelos domínios | `src/integration/agenda-blocks/**`, `src/state/agenda/automation*`, testes de contrato | AGO-120/180; AGO-RN-04/06/09; AGO-IT-06 | BACKLOG · não antecipar implementações ausentes |
| AGO-T08 | Executar acessibilidade, desempenho, offline e evidências E2E. Resultado: relatório real por largura/plataforma e limitações. | P0 | AGO-T03…T07 | testes de componente/E2E/performance, docs de evidência autorizados | AGO-NFR-01…06; AGO-AC-12; AGO-NFT-01…04 | BACKLOG · anexar resultados; não marcar verde sem execução |

## Evidência de conclusão esperada

Schemas/migrations, matriz de recorrência/fuso, testes de proposta/inverso e concorrência, E2E offline, deep links, acessibilidade, desempenho e revisão visual dos frames C31–C34/P41–P48/X02–X14. Nada está `DONE` ou `VERIFIED` nesta rodada.