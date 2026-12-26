# Administração — Design

**Estado:** desenho lógico para console separado. Não cria infraestrutura, RBAC, usuários ou telemetria real.

## 1. Arquitetura e fronteira de confiança

- **Console:** aplicação administrativa separada do bundle/navegação do usuário, com rotas, sessão e política de cache próprios.
- **API administrativa:** superfície separada, autenticação com audience administrativa, autorização por permissão/escopo e validação de toda mutação.
- **Serviços de operação:** filas, incidentes, integrações, métricas e custos consumidos por adaptadores somente leitura ou comandos estreitos.
- **Auditoria:** armazenamento append-only e exportação controlada, separado de logs técnicos com retenção comum.
- **Telemetria:** métricas/agregados sem payload de diário, refeição, sono, mensagens, tokens ou segredos.

O console nunca recebe credenciais de banco, chaves de provedores ou tokens de usuários. A ausência de link no app não substitui autorização no servidor.

## 2. Fluxos e rotas lógicas

| Fluxo | Rota lógica | Estados |
|---|---|---|
| Entrada | `/admin/login`, `/admin/sessao` | MFA quando disponível, acesso negado, sessão expirada/revogada |
| Visão geral | `/admin` | exemplo isolado, normal, degradação parcial, indisponível |
| Contas | `/admin/usuarios`, `/admin/usuarios/[ref]` | busca, pseudônimo, suspensão, revogação, confirmação/motivo |
| Sincronização | `/admin/sincronizacao`, `/admin/lotes/[id]` | carregando, vazio, falha, conflito, retry enfileirado/concluído |
| Incidentes/suporte | `/admin/incidentes`, `/admin/incidentes/[id]` | severidade, reconhecimento, atribuição, resolução, erro |
| Auditoria | `/admin/auditoria`, `/admin/exportacoes/[id]` | filtros, imutável, exportação pendente/pronta/expirada |
| Integrações/custos | `/admin/integracoes`, `/admin/custos` | conectado/degradado, cobertura, fonte indisponível/atrasada |

## 3. Autorização

Permissões propostas, sempre com escopo de ambiente e, quando aplicável, tenant:

- `users.read_pseudonymous`
- `users.sessions.revoke`
- `users.access.suspend`
- `sync.read_metadata`, `sync.retry`
- `incidents.read`, `incidents.acknowledge`, `incidents.resolve`
- `integrations.read_metadata`, `integrations.manage` (separada e mais restrita)
- `audit.read`, `audit.export`
- `metrics.read`, `costs.read`
- `admin.roles.manage` (privilegiada, com confirmação reforçada)

Papéis são conjuntos versionados dessas permissões; não há wildcard. `actor_id`, `role_set`, `session_id`, `environment` e `auth_time` vêm da sessão validada. Operações de maior risco podem exigir autenticação recente/MFA real.

## 4. Modelo conceitual

| Entidade | Campos essenciais |
|---|---|
| `admin_identities` / `admin_role_bindings` | identidade, papel/versão, escopo, validade, aprovador, revisão |
| `admin_sessions` | sessão, identidade, audience, auth_time, expira_em, revogada_em, origem minimizada |
| `admin_audit_events` | `event_id`, actor_ref, action, target_ref, environment, reason, result, payload_hash?, created_at, previous_hash? |
| `support_notes` | conta pseudônima, autor, texto mínimo, visibilidade, criado_em |
| `sync_batches` / `sync_attempts` | lote, origem, estado, tentativas, chave idempotente/hash, erro técnico, timestamps |
| `idempotency_records` | chave, operação, payload_hash, resultado_ref, estado, expira_em |
| `incidents` / `incident_events` | severidade, estado, regra/versão, responsável, histórico, timestamps |
| `integration_status` | provedor/ambiente, estado, última sync, latência/erro, cobertura, atualizado_em |
| `metric_snapshots` | definição/versão, janela, ambiente, valor, cobertura, atualizado_em |
| `cost_snapshots` | fonte, serviço/ambiente/período, valor/moeda ou indisponível, cobertura, atraso, atualizado_em |
| `audit_exports` | solicitante, escopo/filtros, estado, storage_ref privado, expira_em, criado_em |

A trilha é append-only. `previous_hash`/encadeamento pode reforçar detecção de adulteração, mas não substitui controle de acesso, backup e retenção. Correções geram novo evento.

## 5. Comandos críticos

### Suspensão/revogação

`ValidateAdminSession → Authorize → ValidateReason/Scope → Transaction(mutação + auditoria) → RevokeSessions/Enqueue`. O cliente não envia `actor_id`. Suspensão preserva dados, bloqueia novas sessões/sync e pode ser revertida por comando próprio.

### Retry de sincronização

1. Ler metadados do lote e estado atual.
2. Exigir `sync.retry`, motivo e confirmação.
3. Calcular hash canônico da intenção; registrar/validar `(idempotency_key, payload_hash)`.
4. Enfileirar job transacionalmente com a mesma chave do lote quando aplicável.
5. Worker revalida estado, executa e grava resultado/auditoria. Sucesso anterior não é reexecutado; mesma chave com payload diferente é conflito.

Não existe comando genérico “executar SQL”, “repetir payload arbitrário” ou “ler segredo”.

### Exportação de auditoria

Filtros e escopo são validados, o job gera pacote por allowlist, remove dados sensíveis, registra solicitação/conclusão e usa URL/acesso de curta duração. Pacote parcial não fica disponível como completo.

## 6. Métricas, incidentes e custos

- Toda métrica possui definição/versão, janela, ambiente, fonte, cobertura e `updated_at`. Valores de P81–P85 são seeds de exemplo e nunca produção.
- Alertas nascem de regras versionadas sobre telemetria real; falha de coleta gera estado de telemetria indisponível, não “sistema saudável”.
- Custos usam fonte real de billing/exportação quando disponível. Sem fonte, o valor é `null`/indisponível; estimativas são rotuladas e não substituem a ferramenta oficial de preços/faturas.
- Health checks distinguem `build`, `version`, `environment` e horário. Dashboards não afirmam tempo real quando exibem snapshot antigo.

## 7. Alternativas e decisões

| Decisão | Alternativas | Escolha e justificativa |
|---|---|---|
| Superfície | A. rotas admin escondidas no app; B. console separado com API/audience próprios; C. acesso direto ao banco por ferramenta genérica | **B**, reduz exposição e permite políticas específicas. C é rejeitada para operação comum. |
| Autorização | A. papel único de admin; B. RBAC com permissões/escopos e deny by default; C. lista de e-mails no cliente | **B**, necessário para suporte, incidentes, auditoria e menor privilégio. |
| Retry | A. chamada síncrona direta ao provedor; B. comando idempotente + fila/worker; C. reexecutar payload arbitrário | **B**, oferece atomicidade, auditoria e controle de duplicidade. |
| Telemetria | A. consultar payloads de produção; B. metadados/agregados com minimização; C. copiar banco inteiro para analytics | **B**, preserva privacidade e limita impacto. |
| Auditoria | A. logs editáveis; B. eventos append-only + export controlado; C. apenas log de texto sem correlação | **B**, permite investigação e responsabilização; C não atende consultas/escopo. |
| Custos | A. estimar e apresentar como real; B. fonte real com cobertura/indisponível; C. omitir | **B**, atende §17.10 sem inventar valores. |

## 8. Segurança e acessibilidade

Controles: TLS, sessão curta/revogável, MFA quando real, rate limit, reautenticação para risco, CSP e proteção CSRF conforme o mecanismo de sessão, sem tokens em storage acessível quando evitável, auditoria de falhas e alerta de abuso. Nenhuma permissão curinga ou credencial compartilhada.

Tabelas têm cabeçalhos, ordenação/filtro acessíveis, diálogos com foco preso e restaurado, mensagens associadas e ações destrutivas com nome explícito. Layout desktop prioriza operação; consulta essencial em 320–430 px não perde ações.

## 9. Estratégia de testes

- **Puros:** ADM-UT-01…06, incluindo RBAC, hash canônico/idempotência, estados, redação, métricas/cobertura e allowlist.
- **Integração:** papéis/revogação, ações de conta, retry/concorrência, incidentes, exportação, acesso negado a dados de saúde e filtros/paginação.
- **E2E:** estados da visão geral, suspensão/revogação, lote/retry/vazio/erro, incidente, auditoria/exportação, papéis e custos indisponíveis.
- **Segurança:** IDOR, privilege escalation, sessão revogada, replay, CSRF/XSS conforme stack, payload hostil e tentativa de wildcard.
- **Não funcionais:** acessibilidade, carga/limites, responsividade, recuperação de falhas e inspeção de logs/exports.

## 10. Dependências e limites

Depende de `CTA`, contratos de sync e fontes reais de telemetria/custo. RBAC, retenção, moderação, resposta a incidentes e qualquer acesso excepcional exigem revisão de segurança antes de produção. Nenhum recurso ou permissão real é criado por esta especificação.