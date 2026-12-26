# Administração — Requisitos

**Domínio:** §17.10 · **Prefixo:** `ADM` · **Estado:** especificado; somente P81–P85 cobrem o console e não há especificação administrativa dedicada no `pyre-core`.

## 1. Objetivo e fontes

Operar usuários, permissões, sincronização, incidentes, auditoria, métricas, suporte, integrações e custos em ambiente separado, com privilégio mínimo, dados pessoais/de saúde ocultos e toda ação sensível auditada.

- Frames primários: P81 (visão geral), P82 (usuários), P83 (sincronização), P84 (incidentes/suporte), P85 (auditoria).
- Frames complementares: P77 (privacidade), P90 (moderação de conteúdo), C56/C58 (integrações/offline).
- Brief: §17.10, §23–§28 e Fase 12 em §29.
- Legado: `pyre-core` trata de API/infra, mas não define RBAC administrativo, console, suporte, incidentes ou custos.

P81–P85 contêm dados marcados como exemplo. A auditoria não os considera métricas reais, permissões implementadas ou evidência de operação.

## 2. Atores

- **Operador de suporte:** consulta contas pseudônimas e executa ações permitidas, sem conteúdo de saúde.
- **Operador de incidentes:** reconhece/resolve alertas e reprocessa lotes dentro do escopo.
- **Auditor:** consulta/exporta trilha imutável com finalidade e menor exposição.
- **Administrador de acesso:** gerencia papéis/atribuições com aprovação e dupla confirmação para privilégios elevados.
- **Serviço de métricas:** agrega dados técnicos e de negócio sem payloads pessoais.

## 3. Requisitos funcionais

| ID | Requisito (EARS) | Fonte | Prioridade |
|---|---|---|---|
| ADM-010 | O console administrativo deve ser separado da navegação do app e exigir autenticação, autorização por papel e sessão auditada. | P81–P85; §17.10 | Must |
| ADM-020 | O sistema deve aplicar papéis e escopos mínimos para suporte, incidentes, auditoria e administração, negando por padrão e validando no servidor. | P82/P85; §17.10, lacuna de frame para gestão completa | Must |
| ADM-030 | A visão geral deve mostrar estado de serviços, filas, incidentes e métricas agregadas com período, ambiente, atualização e identificação de dados de exemplo. | P81 | Must |
| ADM-040 | O sistema deve permitir localizar contas por identificador pseudônimo/estado/sync e ocultar dados pessoais e de saúde por padrão. | P82 | Must |
| ADM-050 | Ações de ressincronizar, revogar sessões e suspender/reativar acesso devem exigir confirmação, motivo, escopo e registro de auditoria. | P82 | Must |
| ADM-060 | O sistema não deve oferecer personificação silenciosa nem leitura de diários, refeições, sono, fotos ou mensagens; qualquer acesso excepcional deve seguir política própria aprovada. | P82; §26 | Must |
| ADM-070 | O painel de sync deve mostrar lotes, tentativas, falhas, conflitos e chaves idempotentes sem payload sensível. | P83 | Must |
| ADM-080 | A retentativa de lote deve preservar a chave idempotente, validar estado/permissão e impedir duplicação ou reprocessamento de lote já concluído. | P83 | Must |
| ADM-090 | O sistema deve distinguir carregando, vazio, erro, degradação parcial e dados indisponíveis, com timeout e nova tentativa recuperável. | P81/P83–P85 | Must |
| ADM-100 | O sistema deve listar incidentes por severidade/estado, histórico, responsável e ações de reconhecer/atribuir/resolver com confirmação e auditoria. | P84 | Must |
| ADM-110 | Alertas e incidentes devem ser gerados de telemetria real com regras/limiares versionados e ambiente identificado; exemplos não disparam operação real. | P81/P84 | Must |
| ADM-120 | O sistema deve manter trilha imutável e pesquisável de ações administrativas com quem, quando, o quê, alvo pseudônimo, motivo e resultado. | P85 | Must |
| ADM-130 | A exportação de auditoria deve ser controlada, assíncrona, sem dados pessoais/de saúde, com escopo, solicitante, expiração e registro da própria exportação. | P85 | Must |
| ADM-140 | O sistema deve expor métricas de usuários ativos, módulos agregados, filas, falhas, latência e incidentes com definições e janelas consistentes. | P81/P83–P84 | Must |
| ADM-150 | O sistema deve monitorar integrações e serviços, incluindo estado, última sincronização, erros e limites, sem exibir tokens/segredos/URLs privadas. | P81/P83; C56 | Must |
| ADM-160 | O sistema deve apresentar custos e consumo por serviço/ambiente/período a partir de fonte real, com cobertura e atraso; ausência de dado não é custo zero. | §17.10, lacuna de frame | Should |
| ADM-170 | Ações em massa devem ter escopo, prévia, limite, confirmação reforçada, execução idempotente e possibilidade de interrupção segura. | §17.10/§26 | Should |
| ADM-180 | O sistema deve oferecer suporte com notas internas mínimas e histórico, sem transformar o console em canal de exposição de dados sensíveis. | P84 | Should |
| ADM-190 | O sistema deve registrar alterações de papéis/permissões e exigir reautenticação ou segundo fator para operações de maior risco quando disponível. | §26; P82/P85 | Must |
| ADM-200 | O acesso administrativo deve ser revogável imediatamente e sessões/tokens antigos não podem continuar executando mutações após revogação. | P82; §26 | Must |

## 4. Regras de negócio

- **ADM-RN-01 — Negar por padrão:** toda rota/comando administrativo valida papel, escopo, ambiente e estado da sessão no servidor; rotas ocultas não são segurança.
- **ADM-RN-02 — Identidade do operador:** `actor_id`, papel e sessão vêm da autenticação administrativa; jamais de campo editável no cliente.
- **ADM-RN-03 — Motivo obrigatório:** suspensão, revogação, retentativa e resolução exigem motivo e geram evento com resultado, inclusive falha.
- **ADM-RN-04 — Idempotência preservada:** retry usa a mesma chave somente para o mesmo lote/intenção; reutilizar chave com payload diferente é rejeitado.
- **ADM-RN-05 — Logs sem payload:** dados técnicos usam IDs pseudônimos e metadados mínimos; tokens, segredos, conteúdo de saúde e dados pessoais não entram na trilha.
- **ADM-RN-06 — Métrica com definição:** cada número possui janela, fonte, ambiente, última atualização e cobertura; “exemplo” nunca se mistura a produção.
- **ADM-RN-07 — Auditoria imutável:** eventos não são editados/excluídos por operação comum; correções são novos eventos encadeados e exportações também são auditadas.
- **ADM-RN-08 — Suspensão não apaga:** suspender acesso bloqueia novas sessões/sync, mas preserva dados e permite recurso/reativação conforme política.
- **ADM-RN-09 — Custo com cobertura:** fonte de billing indisponível produz “indisponível”, nunca zero; estimativas são rotuladas e não substituem a ferramenta oficial de preços/faturas.

## 5. Estados alternativos e falhas

| ID | Cenário | Resultado obrigatório |
|---|---|---|
| ADM-E-01 | Operador sem escopo | Resposta de acesso negado sem detalhes e nenhuma mutação; tentativa relevante é auditada. |
| ADM-E-02 | Sessão administrativa revogada durante ação | Interromper antes da mutação ou tornar o resultado transacional; não executar com token antigo. |
| ADM-E-03 | Telemetria não responde em 5 s | Mostrar erro/timeout e retry; manter último snapshot identificado, sem declarar operação normal. |
| ADM-E-04 | Retry de lote já concluído | Não duplicar; informar estado atual e chave já utilizada. |
| ADM-E-05 | Retry com mesma chave e payload diferente | Rejeitar por conflito de idempotência e registrar tentativa. |
| ADM-E-06 | Fila vazia | Exibir zero/vazio real com fonte e horário; diferenciar de falha de consulta. |
| ADM-E-07 | Exportação de auditoria interrompida | Não disponibilizar pacote parcial como completo; retomar/gerar novamente com auditoria. |
| ADM-E-08 | Operador tenta acessar dado de saúde | Negar por padrão e não renderizar payload; registrar somente se houver política de auditoria de acesso. |
| ADM-E-09 | Suspensão de conta com fila pendente | Bloquear sync remoto sem apagar dados; explicar estado e permitir reativação controlada. |
| ADM-E-10 | Fonte de custos indisponível/atrasada | Exibir indisponível/atraso e cobertura; não calcular economia ou fatura presumida. |

## 6. Requisitos não funcionais

- **ADM-NFR-01:** autorização e isolamento são testados com múltiplos papéis/usuários e payloads hostis; nenhuma permissão curinga é concedida.
- **ADM-NFR-02:** todas as mutações são transacionais/idempotentes quando aplicável e geram auditoria mesmo em falha.
- **ADM-NFR-03:** dashboards, tabelas, filtros, diálogos e erros são acessíveis por teclado/leitor de tela, foco visível, texto ampliado e contraste AA.
- **ADM-NFR-04:** logs, métricas, traces e exports aplicam redação/minimização e retenção configurada; segredos nunca são lidos para exibição.
- **ADM-NFR-05:** listas usam paginação/virtualização, filtros no servidor e limites de consulta para não degradar produção.
- **ADM-NFR-06:** o console funciona em larguras desktop previstas e em 320–430 px para consulta essencial, sem overflow ou perda de ação.
- **ADM-NFR-07:** telemetria e health checks distinguem ambiente, versão, build e horário; dados de exemplo ficam isolados de produção.

## 7. Critérios de aceite

| ID | Critério verificável | Requisitos | Frames |
|---|---|---|---|
| ADM-AC-01 | Dados papéis distintos, cada rota/comando permite somente escopos previstos e nega por padrão no servidor. | ADM-010/020; RN-01 | P81–P85 |
| ADM-AC-02 | Dada conta encontrada, operador vê apenas campos pseudônimos/necessários e não consegue abrir diários/fotos/sono. | ADM-040/060 | P82 |
| ADM-AC-03 | Dada suspensão/revogação com motivo e confirmação, somente o escopo escolhido é afetado e a ação aparece na auditoria. | ADM-050/200; RN-03 | P82; P85 |
| ADM-AC-04 | Dada falha de lote, retry preserva a chave e não cria duplicidade; repetição após sucesso informa o estado sem reprocessar. | ADM-070/080; RN-04 | P83 |
| ADM-AC-05 | Dada mesma chave com payload diferente, a API rejeita conflito e não altera a fila. | ADM-080; RN-04 | P83 |
| ADM-AC-06 | Dada indisponibilidade de telemetria, a UI mostra erro/timeout e não apresenta o último snapshot como tempo real. | ADM-090 | P83–P85 |
| ADM-AC-07 | Dado incidente, reconhecer/atribuir/resolver exige permissão, registra histórico e não permite apagar a trilha. | ADM-100/120 | P84–P85 |
| ADM-AC-08 | Dada exportação de auditoria, o pacote exclui dados pessoais/de saúde, expira e a própria solicitação fica auditada. | ADM-130 | P85 |
| ADM-AC-09 | Dada métrica, período/ambiente/fonte/atualização/cobertura são visíveis e exemplos não se misturam à produção. | ADM-030/140; RN-06 | P81 |
| ADM-AC-10 | Dada fonte de custos indisponível, o console mostra indisponível/cobertura, não zero nem estimativa apresentada como fatura. | ADM-160; RN-09 | §17.10 |
| ADM-AC-11 | Dada sessão revogada antes de uma mutação, o comando falha sem efeito e a tentativa é registrada. | ADM-200; ADM-E-02 | P82 |
| ADM-AC-12 | Com teclado/leitor de tela, filtros, confirmações, erros e tabelas essenciais são operáveis e o foco não se perde. | ADM-NFR-03/06 | P81–P85 |

## 8. Rastreabilidade de testes

- **Unitários:** ADM-UT-01 RBAC/escopos; ADM-UT-02 idempotência/payload hash; ADM-UT-03 estados de lote/incidente; ADM-UT-04 redação de logs; ADM-UT-05 métricas/cobertura/custos; ADM-UT-06 allowlist de exportação.
- **Integração:** ADM-IT-01 autenticação/papéis/revogação; ADM-IT-02 ações de conta/auditoria; ADM-IT-03 retry/concorrência/idempotência; ADM-IT-04 incidentes/telemetria; ADM-IT-05 exportação controlada; ADM-IT-06 isolamento e acesso negado a saúde; ADM-IT-07 filtros/paginação.
- **Componente/E2E:** ADM-E2E-01 visão geral/estados; ADM-E2E-02 conta/suspensão/revogação; ADM-E2E-03 lote/retry/vazio/erro; ADM-E2E-04 incidente/resolução; ADM-E2E-05 auditoria/exportação; ADM-E2E-06 papéis/acesso negado; ADM-E2E-07 custos indisponíveis.
- **Não funcionais:** ADM-NFT-01 acessibilidade; ADM-NFT-02 carga/limites de consulta; ADM-NFT-03 segurança/autorização/redação; ADM-NFT-04 responsividade/teclado/fonte; ADM-NFT-05 auditoria e recuperação de falhas.

## 9. Dependências e limites

Depende de `CTA` para identidade, dos contratos de sync e de telemetria/custo reais fornecidos pela arquitetura. RBAC, moderação, incident response, retenção, alertas e qualquer acesso excepcional precisam de readiness de segurança antes de produção. Esta especificação não cria infraestrutura, usuários, permissões, segredos ou deploy.