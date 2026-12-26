# Conta e identidade — Design

**Estado:** desenho lógico para integração. Não certifica a implementação existente e não altera `pyre-core`.

## 1. Contexto e decisões preservadas

O requisito mais recente exige uso local antes de conta, sessão persistente, consentimento granular, exportação/exclusão e isolamento por conta. O legado contém autenticação própria por e-mail/JWT e sync; esta proposta mantém esses contratos por trás de um adaptador, sem migrar provedor nem afirmar que Apple/Google estejam disponíveis.

Direção: `engines/identity` para regras puras; `state/identity` para repositórios e transações; `integration/auth` para o provedor real; `ui` apenas para apresentação. Nenhuma tela lê token ou chama provedor diretamente.

## 2. Fluxos e rotas lógicas

| Fluxo | Rota lógica | Estados obrigatórios |
|---|---|---|
| Entrada | `/welcome`, `/onboarding/[step]` | novo, retomada, offline, resposta inválida, edição de resposta |
| Conta | `/login`, `/cadastro`, `/verificar`, `/recuperar-senha` | enviando, código expirado, limite de tentativas, offline, sucesso |
| Perfil e ajustes | `/perfil`, `/ajustes/conta`, `/ajustes/privacidade`, `/ajustes/dispositivos` | vazio, salvando, conflito, permissão negada, erro recuperável |
| Memória e integrações | `/ajustes/memoria`, `/ajustes/integracoes` | consentido, pausado, revogado, fonte indisponível |
| Dados | `/ajustes/exportar`, `/ajustes/excluir-conta` | preparando, pronto, parcial, falha, exclusão pendente/confirmada |

O fluxo principal é `visitante → onboarding local → uso local`; autenticação é oferecida quando agrega sync, dispositivos ou recursos remotos. A barra de destinos não faz parte deste contrato.

## 3. Componentes e contratos

- **`OnboardingController`**: valida cada resposta, persiste rascunho, calcula perguntas condicionais e produz `PlanImpactPreview` quando uma resposta muda.
- **`IdentityProvider` (porta)**: `signUp`, `signIn`, `verify`, `recover`, `refresh`, `revoke`, `listSessions`. A implementação concreta atual fica isolada; erros são normalizados sem enumeração de contas.
- **`SessionVault`**: usa Keychain/Keystore ou mecanismo equivalente. SQLite guarda apenas metadados e referências, nunca segredo bruto.
- **`ConsentLedger`**: comandos `grant`, `revoke`, `pause`, `correctMemory`, com `purpose`, `policy_version`, `revision` e `source`.
- **`AccountMigration`**: copia/vincula dados do `local_subject_id` ao `user_id` em transação, com `migration_id` idempotente e relatório de conflitos.
- **`DataRightsService`**: cria exportações por allowlist e conduz exclusão local/remota, revogação e tombstones.
- **`AccountBoundary`**: fornece `user_id` ativo a todos os repositórios e impede acesso cruzado; na troca de conta, fecha o contexto anterior antes de abrir outro.

Comandos externos usam schemas validados. A UI recebe DTOs sem tokens, códigos, hashes de senha ou dados de outros usuários.

## 4. Modelo conceitual

| Entidade | Campos essenciais | Observações |
|---|---|---|
| `local_profiles` | `local_subject_id`, `user_id?`, `display_name`, `birth_date?`, `height?`, `units`, `onboarding_state`, `revision` | Dados opcionais não são convertidos em zero. |
| `auth_session_metadata` | `session_id`, `user_id`, `device_id`, `state`, `expires_at`, `last_seen_at`, `revision` | Sem access/refresh token. |
| `devices` | `device_id`, `user_id`, `platform`, `display_name`, `last_seen_at`, `revoked_at` | Nome e plataforma são minimizados. |
| `consent_grants` | `id`, `user_id`, `purpose`, `policy_version`, `state`, `granted_at`, `revoked_at`, `revision`, `source` | Revogação mais recente prevalece. |
| `memory_items` | `id`, `user_id`, `key`, `value`, `source`, `state`, `revision`, `updated_at` | Valor validado por schema e editável. |
| `onboarding_drafts` | `local_subject_id`, `step`, `answers_json`, `schema_version`, `updated_at` | Migração posterior preserva respostas válidas. |
| `plan_impact_previews` | `id`, `subject_id`, `base_revisions`, `changes_json`, `inverse_json`, `state`, `expires_at` | Nada é aplicado na geração da prévia. |
| `export_jobs` / `deletion_jobs` | `id`, `user_id`, `scope`, `state`, `requested_at`, `completed_at?`, `expires_at?` | Sem URL pública permanente nem pacote parcial válido. |
| `identity_audit_events` | `id`, `actor_ref`, `action`, `target_ref`, `result`, `reason?`, `created_at` | Sem senha, token ou código. |

Todas as tabelas remotas incluem `user_id` derivado da sessão. O cliente nunca escolhe o `user_id` de autorização.

## 5. Máquina de estados e concorrência

`anonymous → onboarding_local → account_pending_verification → active`; estados ortogonais: `offline`, `reauth_required`, `deletion_pending`, `suspended`. “Pular verificação” mantém o usuário no modo local e não falsifica `active_verified`.

- Refresh e revogação são serializados por sessão. Respostas antigas não reativam sessão revogada.
- Consentimentos usam revisão monotônica por finalidade; `revoked` vence `granted` quando a revisão é mais nova.
- Migração de visitante usa transação local e idempotência remota. Falha parcial deixa o estado retomável, nunca meio perfil ativo.
- Troca de conta fecha repositórios, caches, timers e fila do contexto anterior. Fila não sincronizada exige sincronizar ou descarte confirmado.
- Exclusão grava tombstone antes de qualquer limpeza remota; retries antigos são rejeitados pela revisão/estado da conta.

## 6. Segurança e privacidade

Ameaças e controles mínimos:

- **Roubo de token:** armazenamento seguro, rotação, revogação e TLS; token nunca em log/export.
- **Enumeração/força bruta:** respostas genéricas, rate limit, backoff e códigos de uso único com TTL.
- **Acesso cruzado:** `user_id` exclusivamente da sessão validada e testes com dois usuários.
- **Sessão zumbi:** revogação verificada antes de cada mutação sensível; cache de autorização curto e invalidável.
- **Vazamento por export/log:** allowlist por finalidade, pseudonimização e inspeção automatizada do pacote.
- **Queda para texto puro:** falha de storage seguro bloqueia persistência de credencial ou mantém sessão somente em memória, conforme plataforma; nunca degrada silenciosamente.

## 7. Alternativas e decisões

| Decisão | Alternativas | Escolha e justificativa |
|---|---|---|
| Provedor de identidade | A. autenticação própria existente; B. Cognito/Supabase/outro gerenciado; C. somente social | **A agora, atrás de porta**, porque preserva o trabalho e evita migração nesta fase. B/C só com decisão de arquitetura, custo, credenciais e testes. |
| Momento da conta | A. obrigatória na abertura; B. local-first com conta opcional; C. somente local | **B**, por atender C01–C24, offline e sync sem bloquear valor inicial. |
| Tokens | A. SQLite; B. storage seguro; C. somente memória | **B em nativo**, com fallback seguro por plataforma e C quando storage seguro falhar. A é rejeitada para segredo bruto. |
| Verificação de e-mail | A. bloqueio total; B. pular apenas para modo local; C. pular para tudo | **B**, compatível com C30 sem conceder confiança remota indevida. |
| Exclusão | A. hard delete imediato sem estado; B. exclusão local + job remoto com tombstone; C. somente soft delete indefinido | **B**, com retenção publicada e confirmação real. A compromete retries/auditoria; C não atende ao direito de eliminação. |
| Consentimento | A. booleano global; B. ledger por finalidade/revisão; C. somente no provedor | **B**, necessário para memória, integrações, comunidade e revogação offline. |

## 8. Estratégia de testes

- **Puros (CTA-UT):** normalização/validação, estados da sessão, precedência de revogação, escopo de export, particionamento e idempotência de migração.
- **Integração (CTA-IT):** dois usuários e duas contas no mesmo dispositivo; refresh/revogação; migração interrompida; exclusão com operações antigas; storage seguro indisponível; logs/pacote sem segredos.
- **Componente/E2E:** onboarding retomável, cadastro/verificação, recuperação sem frame de referência, edição com diff, dispositivos, exportação e exclusão. Recuperar senha exige novo frame ou validação de design antes de UI final.
- **Não funcionais:** 320–430 px, teclado, texto ampliado, leitor de tela, foco, contraste, movimento reduzido, rate limit e inspeção de logs.
- **Evidência futura:** resultados de Jest/typecheck/E2E e revisão visual devem ser anexados pelo executor; esta rodada não executou runtime.

## 9. Dependências e riscos

Depende dos contratos de sync do `pyre-core` e de `AGO/ALI/TRE/SON/EST/TRA/PRO` para escopo de exportação/exclusão. Credenciais sociais, retenção jurídica, MFA administrativa e provedor gerenciado são decisões externas. O desenho não cria esses recursos e não altera a infraestrutura atual.