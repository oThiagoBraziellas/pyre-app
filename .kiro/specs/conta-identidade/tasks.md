# Conta e identidade — Tarefas

## Convenções de execução

Nenhuma tarefa abaixo foi executada no REQ-01. Todas começam em **BACKLOG**, com resultado e evidência pendentes. Codex integra e confirma propriedade antes de qualquer edição; executor futuro é o que ele autorizar. Kiro valida aceite/QA; Gemini revisa UI quando disponível. Não há subagentes, delegação de modelo ou custo adicional nesta rodada.

**Prioridade:** P0 = fundação/segurança; P1 = fluxo essencial; P2 = capacidade complementar. **Bloqueio:** dependência ainda não verificada. **Próxima ação:** executar somente após as dependências e registrar commit/testes/evidências reais. **Definição de pronto:** critérios do brief §28 e os IDs de `requirements.md`; nenhum checkbox pode ser marcado apenas por escrever código.

| ID | Objetivo e resultado esperado | Pri. | Dependências | Escopo de arquivos proposto | Aceite e testes | Estado / próxima ação |
|---|---|---|---|---|---|---|
| CTA-T01 | Definir contratos, schemas e máquina de estados de identidade. Resultado: types/validações e decisões sem I/O. | P0 | nenhuma; preservar `pyre-core` | `src/engines/identity/**`, `src/validation/identity/**`, testes adjacentes | CTA-010…200; CTA-UT-01…05; typecheck | BACKLOG · iniciar após confirmação de paths |
| CTA-T02 | Implementar storage seguro e metadados de sessão, sem segredo em SQLite/log. Resultado: vault nativo/web com fallback seguro. | P0 | CTA-T01 | `src/state/identity/session*`, `src/integration/auth/session*`, testes | CTA-050/060/190; CTA-IT-02/06; CTA-NFT-03 | BACKLOG · auditar storage real antes de editar |
| CTA-T03 | Implementar cadastro, login, verificação, recuperação e adaptador do provedor existente. Resultado: fluxos de conta e erros normalizados. | P0 | CTA-T01/T02; contrato de API verificado | `src/integration/auth/**`, `src/state/identity/**`, rotas de auth, testes | CTA-020/030/040/180; CTA-AC-02/03; CTA-IT-02; CTA-E2E-02/03 | BACKLOG · recuperação exige novo frame/validação visual |
| CTA-T04 | Tornar onboarding local, condicional e retomável, com migração idempotente para conta. Resultado: nenhum dado perdido ao autenticar. | P0 | CTA-T01/T03 | `src/state/onboarding/**`, `src/engines/identity/migration*`, fluxo C01–C24, testes | CTA-010/070; CTA-AC-01; CTA-IT-01; CTA-E2E-01 | BACKLOG · mapear perguntas e seeds atuais |
| CTA-T05 | Implementar perfil, preferências, módulos, memória e consentimentos com diff/revogação. Resultado: mudanças reversíveis e isoladas por finalidade. | P1 | CTA-T01/T04; contratos AGO/PRO | `src/state/profile/**`, `src/state/consent/**`, `src/ui/settings/**`, testes | CTA-080…120/170; CTA-AC-05/06/07; CTA-IT-05 | BACKLOG · evitar alterar motores dos demais domínios |
| CTA-T06 | Implementar dispositivos, revogação de sessões, logout e troca segura de conta. Resultado: nenhum dado/fila cruzado entre contas. | P0 | CTA-T02/T03/T04 | `src/state/account-boundary/**`, rotas de dispositivos, testes | CTA-050/130/160/190; CTA-AC-04/08/11; CTA-E2E-06 | BACKLOG · coordenar com sync antes da implementação |
| CTA-T07 | Implementar exportação por allowlist e exclusão com tombstone/job remoto. Resultado: pacote sem segredos e retries antigos inofensivos. | P0 | CTA-T03/T06; política de retenção integrada | `src/state/data-rights/**`, `src/integration/account/**`, rotas de export/exclusão, testes | CTA-140/150/200; CTA-AC-09/10; CTA-IT-03/04 | BACKLOG · retenção jurídica não pode ser inventada |
| CTA-T08 | Integrar estados de UI, acessibilidade, segurança e evidências E2E. Resultado: fluxos operáveis e relatório real de testes/limitações. | P0 | CTA-T03…T07 | rotas/componentes de conta, testes de componente/E2E, docs de evidência autorizados | CTA-NFR-01…06; CTA-AC-12; CTA-NFT-01…04 | BACKLOG · executar testes e revisão visual; anexar evidências |

## Evidência de conclusão esperada

Para cada tarefa: arquivos/commit, requisitos cobertos, comandos e resultados reais, testes de dois usuários, estados de erro/offline, revisão visual quando houver UI e limitações de dispositivo/plataforma. Nenhuma tarefa está `DONE` ou `VERIFIED` nesta rodada.