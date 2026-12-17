# Trabalho — Tarefas

## Convenções de execução

Nenhuma tarefa foi executada no REQ-01. Todas começam em **BACKLOG**, sem resultado/evidência. Codex confirma propriedade/integração; executor futuro por autorização dele. Kiro faz QA; Gemini revisa UI quando disponível. Sem subagentes, modelos adicionais ou custos nesta rodada.

**Prioridade:** P0 = agenda única/dados/privacidade; P1 = núcleo; P2 = assistência/contextos complementares. **Bloqueio:** dependências pendentes ou integração não verificada. **Próxima ação:** indicada por tarefa; DoD do brief §28 e evidências reais são obrigatórios.

| ID | Objetivo e resultado esperado | Pri. | Dependências | Escopo de arquivos proposto | Aceite e testes | Estado / próxima ação |
|---|---|---|---|---|---|---|
| TRA-T01 | Definir schemas de reuniões, projetos, entregas, decisões, ações, foco e revisões sobre a agenda única. Resultado: contratos/versionamento e invariantes. | P0 | AGO-T01; CTA-T01 | `src/engines/trabalho/**`, `src/validation/work/**`, testes | TRA-RN-01…08; TRA-UT-01…06; typecheck | BACKLOG · não criar calendário paralelo |
| TRA-T02 | Implementar reunião vinculada ao evento, pautas, notas, decisões e próximas ações confirmadas. Resultado: mesma identidade após editar horário. | P1 | TRA-T01; AGO-T03/T06 | `src/state/work-meetings/**`, UI de reunião/notas/ações, testes | TRA-010/020/110/170; TRA-AC-01/06; TRA-IT-01 | BACKLOG · responsável externo permanece textual |
| TRA-T03 | Implementar oito contextos T17–T24 com schemas/componentes específicos e privacidade. Resultado: campos/ações contextuais sem duplicar evento. | P1 | TRA-T02 | `src/ui/work/contexts/**`, schemas por contexto, testes de componente | TRA-030/120/130/140/150; TRA-AC-02/07/08; TRA-E2E-02 | BACKLOG · revisar contextos com Gemini quando disponível |
| TRA-T04 | Implementar projetos, entregas, marcos, prazos e vínculos com tarefas/reuniões/decisões. Resultado: histórico e arquivamento sem cascata silenciosa. | P1 | TRA-T01/T02; AGO-T03 | `src/state/projects/**`, UI de projetos, testes | TRA-040/060/170; TRA-AC-03/09; TRA-E-05 | BACKLOG · manter escopo essencial, sem Gantt/PM inflado |
| TRA-T05 | Implementar capacidade/cobertura e cenários de prazo/escopo com patch/inverso. Resultado: excedentes explícitos e nenhuma mudança automática. | P1 | TRA-T04; AGO-T05 | `src/engines/trabalho/capacity*`, `scenarios*`, `src/state/work-scenarios/**`, UI, testes | TRA-050/060; TRA-AC-03; TRA-UT-01/02/06; TRA-IT-04 | BACKLOG · dados ausentes reduzem cobertura |
| TRA-T06 | Implementar foco/pausas/interrupções e revisão semanal/retrospectiva com aplicação atômica/desfazer. Resultado: tempo líquido e plano reversível. | P1 | TRA-T02/T04/T05; AGO-T05 | `src/state/work-focus/**`, `weekly-reviews/**`, UI de foco/revisão, testes | TRA-070…100; TRA-AC-04/05; TRA-UT-03/06; TRA-IT-02/03; TRA-E2E-04/05/06 | BACKLOG · sync parcial não aplica metade do plano |
| TRA-T07 | Implementar assistente de pauta/resumo/ações como proposta revisável e projeções privadas para widgets/compartilhamento. Resultado: nenhuma escrita direta/vazamento. | P2 | TRA-T02/T06; CTA-T05; PRO-T07 | `src/integration/assistant/work*`, `src/integration/work-privacy/**`, UI de revisão/prévia, testes | TRA-150/180; TRA-AC-07/10; TRA-NFT-03 | BACKLOG · indisponível sem provedor/capability real |
| TRA-T08 | Executar acessibilidade, privacidade, offline, desempenho e evidências E2E/visuais. Resultado: relatório real e limitações por plataforma. | P0 | TRA-T02…T07 | testes de componente/E2E/segurança/performance, evidências autorizadas | TRA-NFR-01…06; TRA-AC-11/12; TRA-NFT-01…04 | BACKLOG · anexar resultados; não marcar verde sem execução |

## Evidência de conclusão esperada

Testes de agenda única/capacidade/foco/revisão, sync offline, projeções sem vazamento, E2E dos oito contextos, acessibilidade e revisão dos frames P30/P56/P70/T17–T24/T28/T30/T32/X10–X12/X29/X31–X32. Nada está `DONE` ou `VERIFIED` nesta rodada.