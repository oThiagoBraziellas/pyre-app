# Estudos — Tarefas

## Convenções de execução

Nenhuma tarefa foi executada no REQ-01. Todas começam em **BACKLOG**, sem resultado/evidência. Codex confirma propriedade/integração; executor futuro por autorização dele. Kiro faz QA; Gemini revisa UI quando disponível. Sem subagentes, modelos adicionais ou custos nesta rodada.

**Prioridade:** P0 = scheduler/dados/privacidade; P1 = núcleo; P2 = importação/contextos avançados. **Bloqueio:** dependências pendentes ou capability/provedor não verificado. **Próxima ação:** indicada por tarefa; DoD do brief §28 e evidências reais são obrigatórios.

| ID | Objetivo e resultado esperado | Pri. | Dependências | Escopo de arquivos proposto | Aceite e testes | Estado / próxima ação |
|---|---|---|---|---|---|---|
| EST-T01 | Definir schemas de matérias, documentos, cartões, revisões, questões, tentativas, sessões e planos. Resultado: contratos/versionamento e invariantes. | P0 | CTA-T01; preservar `pyre-core` | `src/engines/estudos/**`, `src/validation/study/**`, testes | EST-RN-01…08; EST-UT-01…07; typecheck | BACKLOG · conferir SM-2/tabelas/telas existentes |
| EST-T02 | Implementar/validar SM-2 versionado, fila, tempo líquido/interrupções e domínio com cobertura. Resultado: cálculos reproduzíveis. | P0 | EST-T01 | `src/engines/estudos/scheduler*`, `time*`, `domain*`, testes | EST-020/040/120/130/140; EST-AC-01/02/07; EST-UT-01/02/05/06 | BACKLOG · preservar algoritmo legado ou versionar mudança |
| EST-T03 | Implementar matérias/cartões/revisões/sessões e sync offline ordenado/idempotente. Resultado: estudo essencial sem rede e sem duplicidade. | P0 | EST-T02; contratos de sync | `src/state/study/**`, `src/ui/study/review/**`, rotas de estudo, testes | EST-010/030/180/190; EST-AC-10; EST-IT-02/03; EST-E2E-01 | BACKLOG · coordenar migrations com Codex |
| EST-T04 | Implementar importação/leitura/correção de PDF por página e vínculos de fonte. Resultado: falhas explícitas, privacidade e trechos rastreáveis. | P2 | EST-T03; parser/capability e licença verificados | `src/integration/documents/**`, `src/state/study-documents/**`, UI de leitura/correção, testes | EST-050/060; EST-AC-03/04; EST-IT-01/05 | BACKLOG · não ativar OCR/upload sem prova e privacidade |
| EST-T05 | Implementar propostas de resumo/cartões por assistente com schema/fonte/revisão. Resultado: nenhuma escrita direta ou citação inventada. | P2 | EST-T03/T04; contrato do assistente transversal | `src/integration/assistant/study*`, UI de revisão de conteúdo, testes de contrato | EST-070/200; EST-AC-04/11; EST-E-10 | BACKLOG · indisponível sem provedor/capability real |
| EST-T06 | Implementar questões, simulados, tentativas, correção versionada e calendário acadêmico. Resultado: seleção/pontuação reproduzíveis. | P1 | EST-T03; AGO-T03 | `src/state/mock-exams/**`, `src/engines/estudos/grading*`, UI de simulado, testes | EST-080/090/100/160; EST-AC-05; EST-UT-03; EST-E2E-03 | BACKLOG · nunca completar prova com questões fictícias |
| EST-T07 | Implementar provas/plano regressivo, capacidade e foco/interrupções/bloqueio por capability. Resultado: excedentes explícitos e retomada coerente. | P1 | EST-T02/T03/T06; AGO-T05 | `src/state/exam-plans/**`, `src/state/focus/**`, `src/platform/focus/**`, UI, testes | EST-110/150; EST-AC-06/08; EST-UT-04; EST-E2E-04/05 | BACKLOG · bloqueio de apps só com API real |
| EST-T08 | Implementar contextos T09–T16, histórico, acessibilidade e evidências E2E/desempenho/privacidade. Resultado: contextos reais e relatório por plataforma. | P1/P0 para QA | EST-T03…T07 | `src/ui/study/contexts/**`, testes de componente/E2E/performance/segurança, evidências autorizadas | EST-170; EST-NFR-01…06; EST-AC-09/12; EST-NFT-01…04 | BACKLOG · revisar UI e anexar resultados reais |

## Evidência de conclusão esperada

Testes de scheduler/tempo/correção/capacidade, contratos de parser/assistente, sync offline, privacidade, E2E e revisão dos frames C48–C49/P54/P63–P64/P69/X65–X78/T09–T16/T28/T30. Nada está `DONE` ou `VERIFIED` nesta rodada.