# Progresso, insights e gamificação — Tarefas

## Convenções de execução

Nenhuma tarefa foi executada no REQ-01. Todas começam em **BACKLOG**, sem resultado/evidência. Codex confirma propriedade/integração e registra a decisão sobre gamificação; executor futuro por autorização dele. Kiro faz QA; Gemini revisa UI quando disponível. Sem subagentes, modelos adicionais ou custos nesta rodada.

**Prioridade:** P0 = contratos/cálculo/privacidade; P1 = indicadores essenciais; P2 = gamificação/insights/cenários/replay. **Bloqueio:** dependências pendentes ou decisão de gamificação não integrada. **Próxima ação:** indicada por tarefa; DoD do brief §28 e evidências reais são obrigatórios.

| ID | Objetivo e resultado esperado | Pri. | Dependências | Escopo de arquivos proposto | Aceite e testes | Estado / próxima ação |
|---|---|---|---|---|---|---|
| PRO-T01 | Definir contratos de leitura, métricas/versões, cobertura, snapshots e estados `insufficient_data/not_comparable`. Resultado: API estável entre domínios. | P0 | CTA-T01; contratos dos domínios | `src/engines/progresso/**`, `src/integration/progress-projections/**`, testes | PRO-RN-01/02; PRO-UT-01/02; typecheck | BACKLOG · não acoplar a tabelas internas sem contrato |
| PRO-T02 | Implementar projeções/snapshots incrementais e recálculo por correção/exclusão com idempotência. Resultado: indicadores reproduzíveis e histórico auditável. | P0 | PRO-T01; contratos de sync | `src/state/progress-snapshots/**`, workers/projeções autorizados, testes | PRO-010/200; PRO-AC-01; PRO-IT-01/02/03 | BACKLOG · medir particionamento e desempenho |
| PRO-T03 | Implementar peso, comparações, cobertura e gráficos/tabelas acessíveis. Resultado: variações válidas e alternativa textual. | P1 | PRO-T02 | `src/state/progress-metrics/**`, `src/ui/progress/charts/**`, rotas de peso/comparação, testes | PRO-020/030/040; PRO-AC-01/03; PRO-UT-01…03 | BACKLOG · preservar unidades/metas históricas |
| PRO-T04 | Implementar INSIGHTS, BALANCE e FORECAST com suficiência, suporte, hipóteses e incerteza. Resultado: nenhuma conclusão causal ou aplicação automática. | P2 | PRO-T02/T03; AGO-T05 | `src/engines/progresso/insights*`, `balance*`, `forecast*`, UI de cenários, testes | PRO-050/070/080/090/100; PRO-AC-02/04; PRO-UT-08 | BACKLOG · poucos registros devem limitar/recusar saída |
| PRO-T05 | Implementar relatórios/replay semanal/mensal/anual com cobertura e fontes navegáveis. Resultado: retrospectiva reproduzível e estados parciais. | P2 | PRO-T02/T03 | `src/ui/progress/replay/**`, `src/state/progress-reports/**`, testes | PRO-110/190; PRO-AC-11; PRO-E2E-04 | BACKLOG · não inventar marcos sem registros |
| PRO-T06 | Implementar sequências/pausas e conquistas/desafios opt-in com definições versionadas/idempotentes. Resultado: critérios transparentes e sem duplicidade. | P2 | PRO-T02; decisão de gamificação integrada | `src/engines/progresso/streaks*`, `achievements*`, `src/state/gamification/**`, UI, testes | PRO-140…170/200; PRO-AC-06…10; PRO-UT-04/05; PRO-IT-02/04; PRO-E2E-06/07 | BACKLOG · começar desativado na migração até opt-in |
| PRO-T07 | Implementar cards/compartilhamento local com allowlist, metadados removidos e preferências de privacidade/gamificação. Resultado: nenhum envio sem ação explícita. | P1 para privacidade; P2 para cards | PRO-T03/T06; CTA-T05 | `src/platform/share/**`, `src/ui/progress/share/**`, preferências, testes | PRO-120/130/170/180; PRO-AC-05/10; PRO-UT-07; PRO-IT-05; PRO-E2E-05 | BACKLOG · nome/local/saúde sensível ocultos por padrão |
| PRO-T08 | Executar acessibilidade, desempenho, privacidade, offline e evidências E2E/visuais. Resultado: relatório real e limitações. | P0 | PRO-T02…T07 | testes de componente/E2E/performance/segurança, evidências autorizadas | PRO-NFR-01…06; PRO-AC-12; PRO-NFT-01…04 | BACKLOG · anexar resultados; não marcar verde sem execução |

## Evidência de conclusão esperada

Contratos/projeções, snapshots dourados por versão, testes de cobertura/sequência/idempotência, cards sem metadados, sync offline, acessibilidade e revisão dos frames P65–P72/X26–X30/X91–X93/G16–G24/V16–V24. Nada está `DONE` ou `VERIFIED` nesta rodada.