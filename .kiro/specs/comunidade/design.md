# Comunidade — Design

**Estado:** desenho lógico para ativação futura opt-in. Não cria backend social, moderação operacional ou deploy.

## 1. Arquitetura e fronteira de confiança

- `state/comunidade`: cache identificado, rascunhos e preferências locais.
- `integration/social`: cliente de APIs autorizadas; não decide visibilidade localmente.
- **Servidor social:** membership, autorização, feed, posts, comentários, reações, amizades/grupos, bloqueios, denúncias e moderação.
- `integration/moderation`: regras de abuso/rate limit e fila de revisão; dados mínimos e auditáveis.
- `ui/comunidade`: feed, composer, detalhe, amigos/grupos e estados de privacidade/moderação.

O servidor é a autoridade para toda leitura/mutação. Esconder botão ou filtrar apenas no cliente não é controle de acesso. Módulos pessoais continuam funcionando quando o serviço social estiver indisponível.

## 2. Fluxos e rotas lógicas

| Fluxo | Rota lógica | Estados |
|---|---|---|
| Opt-in/feed | `/comunidade`, `/comunidade/boas-vindas` | não participante, opt-in, vazio, carregando, offline, erro |
| Criar/editar | `/comunidade/criar`, `/comunidade/post/[id]/editar` | rascunho, prévia, validação, pendente, publicado, falhou |
| Detalhe | `/comunidade/post/[id]` | comentários, reação, denúncia, bloqueio, removido, acesso negado |
| Rede | `/comunidade/amigos`, `/comunidade/grupos/[id]` | convite, pendente, bloqueado, vazio, grupo indisponível |
| Segurança | `/comunidade/configuracoes`, `/comunidade/denuncia/[id]` | visibilidade, denúncia enviada/pendente, moderação |

## 3. Modelo conceitual (servidor)

| Entidade | Campos essenciais |
|---|---|
| `community_memberships` | `user_id`, estado, opted_in_at, saiu_em?, default_visibility, policy_version, revision |
| `posts` | `id`, `author_id`, categoria, texto, visibilidade, moderation_state, source_snapshot_json?, created_at, revision, deleted_at? |
| `post_media` | post, storage_ref, derivative_ref autorizado, tipo, estado de validação, metadados removidos |
| `comments` / `reactions` | post, autor, conteúdo/tipo, moderation_state, chave única, created_at, deleted_at? |
| `friendships` / `friend_requests` / `invites` | par de usuários, estado, solicitado_em, respondido_em, token_hash? |
| `groups` / `group_memberships` | nome/interesse, visibilidade, papel, estado, entrada/saída |
| `blocks` | blocker_id, blocked_id, criado_em, revision, estado |
| `reports` | reporter, alvo_type/id, motivo, snapshot_minimo, estado, criado_em |
| `moderation_actions` | alvo, ação, motivo, actor_ref, policy_version, criado_em, recurso? |
| `social_audit_events` | ação, ator pseudônimo, alvo pseudônimo, resultado, timestamp |

`source_snapshot_json` contém apenas os campos selecionados no composer. Não é referência viva ao treino nem inclui peso/sono/calorias/localização por padrão. IDs públicos não revelam e-mail ou identificadores de autenticação.

## 4. Autorização, bloqueio e moderação

`canView(viewer, post)` considera membership, visibilidade, amizade/grupo, bloqueio nos dois sentidos, estado do autor e moderação. A mesma função/política versionada é usada em feed, detalhe, comentários, reações, mídia e deep links.

- Bloqueio revoga interações e remove conteúdo das projeções locais após sync. Denúncias existentes conservam apenas o snapshot mínimo necessário.
- Contadores são derivados de registros únicos e reconciliados por jobs; retry usa `idempotency_key`.
- Publicação valida texto/mídia, direitos declarados, rate limit e triagem de regras. Se os controles exigidos para publicação pública estiverem indisponíveis, a operação falha fechada como rascunho/erro; não se publica sem controle.
- Revisão humana trata denúncias e sinais de risco, com motivo e auditoria. Moderação não recebe o diário completo do autor.
- Soft delete remove o post das superfícies do usuário; retenção mínima para abuso/moderação segue política publicada e não é apresentada como eliminação imediata universal.

## 5. Feed, mídia e offline

O feed inicial usa cursor por `(created_at, id)` em ordem cronológica e filtros explícitos. Não há ranking opaco nem conteúdo recomendado de não amigos sem decisão própria. Página vazia/erro não é substituída por seeds reais.

Upload usa URL/autorização de curta duração para origem privada, validação de tipo/tamanho e geração de derivado sem EXIF/metadados. Somente o derivado autorizado é servido ao público. Falha de validação não publica o post.

Cache guarda última atualização, visibilidade e membership. Após reconectar, revalida e remove itens que perderam autorização. Publicação/comentário offline só entra em fila se a política permitir; estado pendente/falha é visível e idempotente.

## 6. Alternativas e decisões

| Decisão | Alternativas | Escolha e justificativa |
|---|---|---|
| Participação | A. todos com perfil social por padrão; B. opt-in explícito; C. comunidade removida | **B**, atende P87 e privacidade; C ignora os frames recentes. |
| Visibilidade inicial | A. público por padrão; B. amigos por padrão, público por escolha; C. somente eu sempre | **B**, permite alcance sem exposição automática. |
| Origem do post | A. referência viva ao treino; B. snapshot explícito; C. copiar todos os dados do treino | **B**, o usuário controla o que sai e alterações futuras não vazam. |
| Feed | A. cronológico com filtros; B. ranking por engajamento; C. somente grupos | **A inicialmente**, simples/previsível e sem otimização manipulativa. |
| Moderação | A. somente após denúncia, sem controles; B. triagem + denúncia + bloqueio + auditoria; C. revisão humana de tudo antes de publicar | **B**, viável e segura para o primeiro release; C pode ser avaliada para categorias de risco. |
| Bloqueio | A. apenas ocultar localmente; B. relação autoritativa no servidor | **B**, necessária para feed, convites, menções, comentários e mídia. |

## 7. Segurança e acessibilidade

Ameaças prioritárias: IDOR, enumeração de contas, spam, assédio, vazamento por mídia/EXIF, scraping, abuso de denúncia e revogação incompleta. Controles: autorização no servidor, respostas genéricas para convites, rate limit por ação/risco, validação de upload, minimização, auditoria e testes com dois usuários.

Feed/composer/detalhe/moderação possuem labels, foco, anúncios de estado, alvos ≥44 px, texto ampliado e alternativa a gestos/ícones. Contadores e estados não dependem só de cor. Layouts funcionam em 320–430 px e textos longos.

## 8. Estratégia de testes

- **Puros:** COM-UT-01…06, incluindo matriz de visibilidade/bloqueio, allowlist, rate limit, contadores e estados de moderação.
- **Integração:** dois ou mais usuários para IDOR e visibilidade; amizade/bloqueio; denúncia/auditoria; cache/revalidação; exclusão social; uploads hostis.
- **E2E:** opt-in/feed, criar/prévia/publicar, comentários/reações, amigos/grupos, denúncia/bloqueio, exclusão/saída e offline/retry.
- **Abuso:** payloads grandes, tipos falsos, spam, convite para bloqueado, deep link sem autorização, replay e corrida de contadores.
- **Não funcionais:** acessibilidade, paginação/desempenho, 320–430 px, fonte ampliada, movimento reduzido e revisão de logs/mídia.

## 9. Dependências e limites

Depende de `CTA`, `ADM` e `PRO`. Antes de ativar: threat model, política de moderação/retenção, custos, testes de autorização e revisão visual. Nenhum conteúdo real, integração ou readiness é afirmado nesta rodada.