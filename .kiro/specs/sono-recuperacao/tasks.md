# Sono e recuperação — Tarefas

## Convenções de execução

Nenhuma tarefa foi executada no REQ-01. Todas começam em **BACKLOG**, sem resultado/evidência. Codex confirma propriedade/integração; executor futuro por autorização dele. Kiro faz QA; Gemini revisa UI quando disponível. Sem subagentes, modelos adicionais ou custos nesta rodada.

**Prioridade:** P0 = cálculo/dados/privacidade; P1 = núcleo; P2 = integrações/recursos complementares. **Bloqueio:** dependências pendentes ou capability/fórmula não validada. **Próxima ação:** indicada por tarefa; DoD do brief §28 e evidências reais são obrigatórios.

| ID | Objetivo e resultado esperado | Pri. | Dependências | Escopo de arquivos proposto | Aceite e testes | Estado / próxima ação |
|---|---|---|---|---|---|---|
| SON-T01 | Definir schemas de episódios, metas versionadas, fontes, check-ins e snapshots. Resultado: contratos e invariantes de intervalo/fuso. | P0 | CTA-T01; preservar `pyre-core` | `src/engines/sono/**`, `src/validation/sleep/**`, testes | SON-RN-01…08; SON-UT-01…08; typecheck | BACKLOG · conferir motores/tabelas existentes |
| SON-T02 | Implementar intervalo, dia de despertar, turnos, cobertura e múltiplos episódios. Resultado: duração/regularidade sem duplicidade. | P0 | SON-T01; biblioteca de tempo verificada | `src/engines/sono/intervals*`, `coverage*`, `regularity*`, testes | SON-010/020/040/110/120; SON-AC-01/04/05; SON-UT-01…03/05 | BACKLOG · incluir DST e fronteiras |
| SON-T03 | Implementar dívida/snapshots com versão, cobertura e dados insuficientes. Resultado: indicador reproduzível e consumidores versionados. | P0 | SON-T02 | `src/engines/sono/debt*`, `recovery*`, `src/state/sleep-snapshots/**`, testes | SON-050/060/090; SON-AC-02/03/07; SON-UT-04/06/08 | BACKLOG · validar baseline do legado antes de ativar |
| SON-T04 | Implementar registro/edição/exclusão, metas/rotina, check-in e sync offline. Resultado: histórico revisável e recálculo de dependentes. | P1 | SON-T02/T03; contratos de sync | `src/state/sleep/**`, UI de registro/meta/rotina/check-in, testes | SON-030/070/080/140/160; SON-AC-08/09/11; SON-IT-01/03 | BACKLOG · invalidação de propostas ainda não aplicadas |
| SON-T05 | Publicar snapshots para Hoje/Treino/Progresso e notificações com explicação/privacidade. Resultado: consumidores sem acesso direto a dados sensíveis. | P1 | SON-T03/T04; AGO-T05; TRE-T05 | `src/integration/sleep-indicators/**`, projeções/consumidores, testes de contrato | SON-100/170/180; SON-AC-07/09; SON-IT-05 | BACKLOG · nenhum score quando cobertura insuficiente |
| SON-T06 | Implementar adaptadores de fontes autorizadas, deduplicação/merge e revogação. Resultado: manual preservado e procedência visível. | P2 | SON-T04; CTA-T05; capability/permissão disponível | `src/integration/health/**`, `src/state/sleep-sources/**`, UI de fontes, testes | SON-130/150; SON-AC-06/10; SON-IT-02/04 | BACKLOG · HealthKit/Health Connect/wearable só com teste real |
| SON-T07 | Integrar UI/gráficos/textos/notificações com estados vazio, erro e dados insuficientes. Resultado: fluxos completos e linguagem não clínica. | P1 | SON-T04/T05 | `src/ui/sleep/**`, rotas de sono, testes de componente | SON-040/070/080/090/180; SON-E2E-01…06 | BACKLOG · revisar estados com Gemini quando disponível |
| SON-T08 | Executar acessibilidade, privacidade, desempenho, offline e evidências E2E/plataforma. Resultado: relatório real e limitações. | P0 | SON-T04…T07 | testes de componente/E2E/plataforma/performance, evidências autorizadas | SON-NFR-01…06; SON-AC-12; SON-NFT-01…04 | BACKLOG · anexar resultados; não marcar verde sem execução |

## Evidência de conclusão esperada

Testes de fórmula/intervalo/fuso/cobertura, integrações com procedência, sync offline, consumidores, acessibilidade e revisão dos frames C50–C51/P55/P61–P62/P68/X13–X14/X79–X81/X94–X95. Nada está `DONE` ou `VERIFIED` nesta rodada.