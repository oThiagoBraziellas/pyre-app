# Contrato da API PYRE (cliente ↔ AWS)

Base: `EXPO_PUBLIC_API_URL` (ex.: `https://<id>.execute-api.sa-east-1.amazonaws.com`). JSON UTF-8. Erros: `{ "error": "<codigo>", "message": "<pt-BR>" }` com status HTTP adequado.
Auth: header `Authorization: Bearer <jwt>` em tudo exceto `/health`, `/auth/*`, `/fn/push-key` e rotas com token próprio (`widget-now`, `sleep-intake`).

## Saúde
`GET /health` → `{ ok: true, db: true, version: "<commit>" }`

## Auth (e-mail e senha; Apple/Google depois)
`POST /auth/signup` `{ email, password, name? }` → `{ token, userId }`
`POST /auth/login` `{ email, password }` → `{ token, userId }`
`GET /auth/me` → `{ userId, email, name }`

## Sync (documentos genéricos, last-write-wins por `updated_at`)
Documento: `{ collection: string, id: string, data: object, updated_at: number /* epoch ms */, deleted: boolean }`
`POST /sync/push` `{ ops: [{ op_id: string, ...Documento }] }` → `{ applied: string[] /* op_ids */ }`  (idempotente por `op_id`; se o servidor já tiver `updated_at` maior, ignora mas conta como aplicado)
`GET /sync/pull?since=<ms>` → `{ docs: Documento[], now: number }`
Coleções usadas pelo app: `profile, settings, templates, sessions, meals, water, subjects, cards, reviews, study_sessions, sleep, weight, events, blocks`.

## Funções (nomes da especificação)
- `POST /fn/meal-vision` `{ imageBase64, mime }` → `{ items: [{ name, grams }], remainingToday }` (limite 5/dia/usuário; 429 `limite_diario`). Sem chave de modelo configurada → 503 `indisponivel`.
- `GET /fn/push-key` → `{ publicKey }` (VAPID)
- `POST /fn/send-push` `{ subscription?, title, body }` → `{ sent: boolean, remainingToday }` (teto diário em `settings.push_cap`, padrão 4)
- `POST /fn/ical-proxy` `{ url }` → `{ ics: string }` (só https, até 2 MB, timeout 8 s, bloqueia IPs privados)
- `POST /fn/token-issue` `{ scope: "widget-now" | "sleep-intake" }` → `{ token, url }`; `DELETE /fn/token-issue/:id`
- `GET /fn/widget-now?t=<token>` → `{ title, start, readiness, loadNote }` (lê o último `blocks`/`settings` sincronizado)
- `POST /fn/sleep-intake?t=<token>` `{ date: "YYYY-MM-DD", minutes }` → `{ ok: true }` (grava doc `sleep`)

## Comunidade
Rotas `/social/*` e `/media/:id`: contrato em `docs/specs/social/design.md`.

## Avisos e moderação
Rotas `/push/*`: `docs/specs/push/design.md`. Denúncias, fila, suspensão e contestação: `docs/specs/moderacao/design.md`.
