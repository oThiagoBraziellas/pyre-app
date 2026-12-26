# Social: início, clubes, chat e notificações

Pedido do Thiago em 26/12/2026: a casinha vira um "explorar" com fotos das pessoas, chat, notificações e clubes. Detalha `.kiro/specs/comunidade`.

## Regras
- Participar é opcional. Sem perfil social (`social_profiles`) a pessoa não aparece para ninguém e não lê o feed.
- Nada é publicado sozinho. Nada de publicação, pessoa, curtida ou número inventado.
- O servidor decide tudo: público, bloqueio, denúncia e limite. Bloqueio vale para os dois lados em feed, perfil, comentários, chat, clubes (ranking e membros) e notificações.
- Resposta igual para pessoa inexistente e pessoa que me bloqueou: 404 `nao_encontrado`.
- Identificador público é o `handle`. Nunca devolver `user_id`, e-mail ou dado de saúde.
- Exceto `GET /social/me` e `POST /social/me`, toda rota `/social/*` sem perfil social responde 403 `sem_perfil`.

## Tipos (JSON)
```
Person  { handle, name, avatar: string|null }                     avatar e photo são caminhos: "/media/<uuid>"
Profile Person + { bio, followers, following, posts, isMe, iFollow, canMessage }
Post    { id, author: Person, kind, text, photo: string|null, photoRatio: number|null, facts: {label,value}[],
          club: {id,name}|null, audience: 'todos'|'seguidores'|'clube', at: epoch ms, likes, comments, iLike, mine }
Comment { id, author: Person, text, at, mine }
Club    { id, name, about, city: string|null, photo: string|null, members, iAmIn, mine }
Message { id, text, at, mine }
Notice  { id, kind: 'curtida'|'comentario'|'seguidor'|'clube', actor: Person, postId: string|null, clubId: string|null, at, read }
```
`kind` de post: `treino | corrida | refeicao | estudo | sono | livre`.
Listas paginadas aceitam `?before=<cursor>` e devolvem `next: string|null` (cursor opaco por data e id). Página de 20.

## Rotas (todas com Bearer, menos /media)
| Rota | Corpo / consulta | Resposta |
|---|---|---|
| GET /social/me | | `{ profile: Profile|null, unread: { messages, notices } }` |
| POST /social/me | `{ handle, name, bio, avatar?: Photo|null, accept?: true }` | `{ profile }`. `accept: true` obrigatório ao criar. 409 `handle_em_uso`. `avatar` ausente mantém, null remove |
| DELETE /social/me | | `{ left: true }` apaga tudo que é social; clubes meus passam ao membro mais antigo ou somem sem membros |
| GET /social/feed | `scope=explorar|clubes|seguindo`, `kind?`, `club?` (só com `scope=clubes`, exige ser membro), `before?` | `{ posts, next }` |
| GET /social/people | `q?` (sem q: quem publicou mais recentemente) | `{ people: Profile[] }` até 30, sem mim |
| GET /social/people/:handle | `before?` | `{ profile, posts, next }` |
| POST /social/people/:handle/follow | `{ on }` | `{ profile }` |
| POST /social/people/:handle/block | `{ on }` | `{ on }` bloquear desfaz seguir dos dois lados |
| GET /social/blocked | | `{ people: Person[] }` |
| POST /social/posts | `{ id: uuid, kind, text, facts?, audience, clubId?, photo?: Photo }` | 201 `{ post }`; mesmo id do mesmo autor devolve o existente com 200. `clubId` obrigatório e ser membro quando `audience='clube'` |
| GET /social/posts/:id | | `{ post }` |
| DELETE /social/posts/:id | | `{ deleted: true }` só o autor |
| POST /social/posts/:id/like | `{ on }` | `{ likes, iLike }` |
| GET /social/posts/:id/comments | `before?` | `{ comments, next }` mais novos primeiro |
| POST /social/posts/:id/comments | `{ id: uuid, text }` | 201 `{ comment }` idempotente |
| DELETE /social/comments/:id | | `{ deleted: true }` autor do comentário ou do post |
| POST /social/report | `{ target: 'post'|'comentario'|'pessoa'|'clube'|'mensagem', id, reason }` | `{ received: true }` uma por pessoa e alvo |
| GET /social/clubs | `q?`, `mine=1?` | `{ clubs }` até 50, por membros |
| POST /social/clubs | `{ id: uuid, name, about, city?, photo?: Photo }` | 201 `{ club }` quem cria já entra. Até 5 clubes por pessoa |
| GET /social/clubs/:id | | `{ club, ranking: { person: Person, days }[], members: Person[] }` |
| POST /social/clubs/:id/join | `{ on }` | `{ club }` dono não sai: apaga |
| DELETE /social/clubs/:id | | `{ deleted: true }` só o dono; apaga as publicações do clube |
| GET /social/chats | | `{ chats: { person: Person, last: Message, unread }[] }` |
| GET /social/chats/:handle | `before?` | `{ person, canMessage, messages, next }` mais novas primeiro; marca como lidas |
| POST /social/chats/:handle | `{ id: uuid, text }` | 201 `{ message }` 403 `sem_permissao` se `canMessage` for falso |
| GET /social/notices | `before?` | `{ notices, next }` |
| POST /social/notices/read | | `{ ok: true }` |
| GET /media/:id | sem login | bytes `image/jpeg`, `Cache-Control: public, max-age=31536000, immutable`, `X-Content-Type-Options: nosniff` |

`Photo = { base64 }`, só JPEG, até 1,5 MB decodificado. O servidor confere a assinatura, lê largura e altura do SOF e **remove os segmentos APP1 a APP15 e COM** (EXIF e GPS) antes de guardar.
Ranking do clube: dias distintos, na semana atual (segunda a domingo, America/Sao_Paulo), com post `treino` ou `corrida` publicado naquele clube.
`canMessage`: a pessoa me segue ou já me escreveu, e não há bloqueio.
Feed `explorar`: `audience='todos'`, de todos, inclusive meus. `seguindo`: de quem sigo e meus, `todos` e `seguidores`. `clubes`: publicações dos clubes em que estou.

## Validação e abuso
- handle: `^[a-z0-9_.]{3,24}$`, minúsculo, com reservados (pyre, admin, suporte, oficial). name 1 a 40, bio até 160, texto do post até 1000 (texto ou foto obrigatório), comentário 1 a 500, mensagem 1 a 1000, clube 3 a 40, about até 200, city até 40, até 4 facts de 24/24.
- Por dia: 20 posts, 200 comentários, 300 mensagens, 200 follows. Passou: 429 `limite_diario`.
- 3 denúncias de pessoas diferentes escondem post, comentário ou clube até revisão (`hidden_at`). Pessoa e mensagem só entram na fila. `admin.mjs reports`, `admin.mjs hide|restore <tipo> <id>`.
- `GET /account/export` passa a incluir o social; excluir a conta apaga por cascade, com a mesma regra de clubes do DELETE /social/me.

## Banco
Migração `003_social.sql`. Fotos em `social_media(id uuid, user_id, bytes bytea, ratio)`. shortcut: fotos no Postgres, passar para S3 quando o backup diário pesar.
