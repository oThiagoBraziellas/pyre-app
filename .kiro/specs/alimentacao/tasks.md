# Alimentação — Tarefas

## Convenções de execução

Nenhuma tarefa foi executada no REQ-01. Todas começam em **BACKLOG**, sem resultado/evidência. Codex confirma propriedade/integração; executor futuro por autorização dele. Kiro faz QA; Gemini revisa UI quando disponível. Sem subagentes, modelos adicionais ou custos nesta rodada.

**Prioridade:** P0 = dados/cálculo/segurança; P1 = núcleo; P2 = captura/planejamento avançado. **Bloqueio:** dependências pendentes, fonte/licença/provedor não verificado. **Próxima ação:** indicada por tarefa; DoD do brief §28 e evidências reais são obrigatórios.

| ID | Objetivo e resultado esperado | Pri. | Dependências | Escopo de arquivos proposto | Aceite e testes | Estado / próxima ação |
|---|---|---|---|---|---|---|
| ALI-T01 | Definir schemas de alimentos, snapshots, drafts, refeições, receitas, unidades e comandos. Resultado: contratos/versionamento e invariantes. | P0 | CTA-T01; preservar `pyre-core` | `src/engines/nutricao/**`, `src/validation/nutrition/**`, testes | ALI-RN-01…08; ALI-UT-01…08; typecheck | BACKLOG · conferir motores/TACO existentes |
| ALI-T02 | Validar/empacotar catálogo local com procedência/licença e busca offline. Resultado: versão identificada e nenhuma nutriente fictício. | P0 | ALI-T01; fonte e licença verificadas | `src/state/food-catalog/**`, scripts de importação autorizados, assets de catálogo, testes | ALI-060/200; ALI-AC-07/09; ALI-IT-03 | BACKLOG · bloqueado até validar fonte/licença |
| ALI-T03 | Implementar conversões, diário, água, snapshots e revisão/confirmação transacional. Resultado: registro manual offline e recálculo correto. | P0 | ALI-T01/T02; contratos de sync | `src/state/meals/**`, `src/engines/nutricao/calc*`, UI de diário/revisão, testes | ALI-010/020/070/080/180; ALI-AC-01/02/08/11; ALI-IT-01/02 | BACKLOG · incluir idempotência e desfazer |
| ALI-T04 | Implementar receitas, favoritos, restrições/alergias e substituições. Resultado: rendimento/porção corretos e alertas com incerteza. | P1 | ALI-T03 | `src/state/recipes/**`, `src/engines/nutricao/substitutions*`, UI, testes | ALI-090/100/110; ALI-AC-04/05; ALI-UT-03/04 | BACKLOG · nenhuma promessa de segurança de alérgeno |
| ALI-T05 | Implementar captura por foto/galeria/voz/código como candidatos revisáveis. Resultado: nenhum candidato salvo sem confirmação e fallback manual. | P2 | ALI-T03; CTA-T05; capability/provedor verificado | `src/integration/food-capture/**`, `src/state/meal-drafts/**`, UI de captura, testes de contrato | ALI-030/040/050/070; ALI-AC-02/03; ALI-E2E-02/03 | BACKLOG · não ativar serviço sem custo/privacidade/teste |
| ALI-T06 | Implementar plano semanal, compras, despensa/preparo e orçamento com cobertura. Resultado: consolidação segura e preços ausentes explícitos. | P1 | ALI-T03/T04; AGO-T05 | `src/state/meal-planning/**`, `src/engines/nutricao/shopping*`, `budget*`, UI, testes | ALI-120/130/140/170; ALI-AC-05/06; ALI-IT-04; ALI-E2E-04/06 | BACKLOG · baixa de estoque exige confirmação |
| ALI-T07 | Implementar restaurante, suplementos e comparação com metas sem recomendação clínica. Resultado: estimativas/procedência e registro voluntário. | P2 | ALI-T03/T04 | `src/ui/nutrition/restaurant/**`, `supplements/**`, estado correspondente, testes | ALI-150/160/190; ALI-AC-10 | BACKLOG · validar textos e estados com QA |
| ALI-T08 | Executar acessibilidade, segurança de mídia/logs, desempenho, offline e evidências E2E/visuais. Resultado: relatório real e limitações. | P0 | ALI-T02…T07 | testes de componente/E2E/performance/segurança, evidências autorizadas | ALI-NFR-01…06; ALI-AC-12; ALI-NFT-01…04 | BACKLOG · anexar testes; não marcar verde sem execução |

## Evidência de conclusão esperada

Fonte/licença do catálogo, testes de cálculo/snapshots, contratos de captura, sync offline, mídia/logs, E2E e revisão dos frames C40–C47/P57–P60/X49–X64/T25–T26/T29. Nada está `DONE` ou `VERIFIED` nesta rodada.