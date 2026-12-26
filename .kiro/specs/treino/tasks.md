# Treino e esportes — Tarefas

## Convenções de execução

Nenhuma tarefa foi executada no REQ-01. Todas começam em **BACKLOG**, sem resultado/evidência. Codex confirma propriedade/integração; executor futuro por autorização dele. Kiro faz QA; Gemini revisa UI quando disponível. Sem subagentes, modelos adicionais ou custos nesta rodada.

**Prioridade:** P0 = sessão/dados/segurança; P1 = núcleo; P2 = modalidades/integrações. **Bloqueio:** dependências pendentes ou capability não verificada. **Próxima ação:** indicada por tarefa; DoD do brief §28 e evidências reais são obrigatórios.

| ID | Objetivo e resultado esperado | Pri. | Dependências | Escopo de arquivos proposto | Aceite e testes | Estado / próxima ação |
|---|---|---|---|---|---|---|
| TRE-T01 | Definir schemas de ficha, sessão, séries, modalidades, snapshots e comandos idempotentes. Resultado: contratos e registry de modalidades. | P0 | CTA-T01; preservar motores `pyre-core` | `src/engines/treino/**`, `src/validation/workout/**`, testes | TRE-RN-01…08; TRE-UT-01…08; typecheck | BACKLOG · conferir motores e tabelas existentes |
| TRE-T02 | Implementar/ajustar rotação, métricas, recordes e unidades com snapshots versionados. Resultado: cálculos reproduzíveis e comparáveis. | P0 | TRE-T01 | `src/engines/treino/rotation*`, `metrics*`, `records*`, testes | TRE-040/080/090/190; TRE-AC-03; TRE-UT-01…03/07 | BACKLOG · preservar fórmulas validadas ou versionar mudanças |
| TRE-T03 | Implementar ficha/biblioteca/exercícios personalizados e mídia confiável. Resultado: CRUD, busca e ausência de demonstração explícita. | P1 | TRE-T01/T02 | `src/state/workout-plans/**`, `src/ui/workout/library/**`, rotas de ficha, testes | TRE-010/020/030; TRE-AC-01; TRE-E2E-01 | BACKLOG · auditar mapeamento de poses atual |
| TRE-T04 | Implementar agregado/player persistente, timer, comandos, pausa/retomada/finalização parcial. Resultado: recuperação após background/reinício. | P0 | TRE-T01/T02/T03; contratos de sync | `src/state/workout-sessions/**`, `src/ui/workout/player/**`, platform keep-awake, testes | TRE-050/060/070/200; TRE-AC-02/11; TRE-IT-01/02/03; TRE-E2E-04 | BACKLOG · testar lifecycle em plataforma real/disponível |
| TRE-T05 | Implementar substituições, academia lotada, compactação e adaptação por prontidão com diff/inverso. Resultado: somente sessão muda após confirmação. | P1 | TRE-T04; SON-T05 | `src/engines/treino/adaptation*`, `src/state/workout-adaptations/**`, UI de adaptação, testes | TRE-100/110/120; TRE-AC-04/05/06; TRE-UT-04/05; TRE-E2E-02/03 | BACKLOG · nenhuma alteração automática de ficha |
| TRE-T06 | Implementar contextos T01–T08, circuitos/superséries e comparação por modalidade. Resultado: campos/ações específicos e histórico coerente. | P1 | TRE-T03/T04 | `src/ui/workout/modalities/**`, schemas de métricas, player de circuito, testes | TRE-130/140/150/190; TRE-AC-07/08; TRE-E2E-05/06 | BACKLOG · priorizar modalidades já existentes; demais P2 |
| TRE-T07 | Implementar fotos privadas, importação externa e projeções de widget/live activity com capabilities reais. Resultado: procedência/deduplicação/privacidade e fallback. | P2 | TRE-T04/T06; CTA-T05/T07 | `src/integration/fitness/**`, `src/state/progress-media/**`, `src/platform/workout-live/**`, testes | TRE-160/170/180; TRE-AC-09/10; TRE-IT-04/05 | BACKLOG · cada integração exige ambiente/permissão disponível |
| TRE-T08 | Executar acessibilidade, desempenho, lifecycle, offline e evidências E2E/visuais. Resultado: relatório por dispositivo/SO e limitações. | P0 | TRE-T03…T07 | testes de componente/E2E/plataforma/performance, evidências autorizadas | TRE-NFR-01…06; TRE-AC-12; TRE-NFT-01…05 | BACKLOG · não declarar GPS/wearable/Live Activity sem teste |

## Evidência de conclusão esperada

Testes de motores, restauração do player, sync offline, mídia/logs, E2E por modalidade, acessibilidade e revisão dos frames C25–C39/P34–P40/X33–X48/T01–T08. Nada está `DONE` ou `VERIFIED` nesta rodada.