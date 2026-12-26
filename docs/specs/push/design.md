# Notificações que chegam com o app fechado

## Regras
- Só depois de a pessoa ligar no app. Cada aparelho é uma inscrição; sair da conta apaga a inscrição daquele aparelho.
- O texto nunca mostra conteúdo privado: mensagem nova diz só quem escreveu.
- Quem está bloqueado não gera aviso. Ação repetida (curtir de novo) não avisa de novo.
- Falha no envio nunca derruba a ação que gerou o aviso. O envio acontece depois do commit.
- Inscrição morta (404 ou 410) é apagada.

## Tabelas (migração 004)
- `push_subscriptions(id uuid pk, user_id fk cascade, endpoint text unique, p256dh, auth, tz text, created_at, seen_at)`. O mesmo endpoint em outra conta passa para a conta nova. Máximo 10 por pessoa (sai a mais antiga).
- `push_prefs(user_id pk fk cascade, off text[] not null default '{}')`: tipos desligados.
- `push_reminders(user_id fk cascade, key text, minute int 0..1439, days int[] (0 = domingo) , title text ≤60, body text ≤140, url text, last_sent date, pk(user_id,key))`. Máximo 20 por pessoa.

## Rotas (todas com login)
- `GET /push` → `{ publicKey, devices: number, off: string[] }`
- `POST /push/subscribe` `{ endpoint, keys: { p256dh, auth }, tz }` → `{ devices }`. `endpoint` só https e só dos serviços conhecidos: `fcm.googleapis.com`, `*.push.apple.com`, `*.push.services.mozilla.com`, `*.notify.windows.com` (evita SSRF). `tz` é IANA válido.
- `POST /push/unsubscribe` `{ endpoint }` → `{ devices }`
- `PUT /push/prefs` `{ off: Kind[] }` → `{ off }`. Kind: `mensagem, comentario, curtida, seguidor, clube, moderacao, lembrete`
- `PUT /push/reminders` `{ items: [{ key, minute, days, title, body, url }] }` → `{ count }`, substitui a lista inteira sem reenviar o que já saiu hoje. `url` é caminho interno (`/` seguido de caractere que não seja `/`).
- `POST /push/test` → `{ sent: number }`, no máximo 5 por dia.

## Envio
- Corpo: `{ title, body, url, tag }`. `tag` agrupa: `mensagem:<handle>`, `post:<id>`, `seguidor`, `clube:<id>`, `lembrete:<key>`.
- Mensagem: título = nome, corpo = "Mandou uma mensagem", url `/conversa/<handle>`. Comentário e curtida: `/post/<id>`. Seguidor: `/pessoa/<handle>`. Clube: `/clube/<id>`.
- Curtidas: no máximo um aviso por publicação a cada hora.
- Lembretes: varredura a cada minuto no processo da API, no fuso do aparelho mais recente. Tolera atraso de até 10 minutos e nunca manda duas vezes no mesmo dia, mesmo com dois processos (UPDATE condicional em `last_sent`).
- O teto diário (`settings.push_cap`) vale para lembretes, não para mensagens.
