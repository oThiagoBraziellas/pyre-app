# Denúncias com análise dentro do app

## Papéis
- `users.moderator boolean default false`, ligado só por linha de comando: `admin moderator <email> on|off`. Nenhuma rota muda esse campo.
- Quem não é moderador recebe 404 nas rotas de moderação.

## Banco (migração 005)
- `social_reports` ganha `status text default 'aberta'` (`aberta, mantida, removida`), `decided_at`, `decided_by` (sem cascade: `on delete set null`), `note text`.
- `social_profiles.suspended_until timestamptz`.
- `social_moderation_log(id, moderator_id set null, target, target_id, action, note, created_at)`.
- `social_notices.kind` aceita `moderacao` e ganha `text`; `actor_id` passa a aceitar nulo.
- A denúncia guarda uma cópia do conteúdo (`snapshot jsonb`: texto, id da foto, autor) para a análise não depender de o autor ter apagado.

## Rotas de quem denuncia
- `GET /social/reports` → `{ reports: [{ target, reason, at, status, note }] }`: as minhas.
- `GET /social/me` ganha `moderator: boolean`, `suspendedUntil: number|null` e, para moderador, `unread.reports`.

## Rotas do moderador
- `GET /social/moderation?status=aberta|decidida&before=` → `{ items: [{ target, targetId, reports: number, reasons: string[], firstAt, hidden: boolean, status, person: Person|null, text, photo, clubName }], next }`: agrupado por alvo, mais antigo primeiro nas abertas. Mostra só a mensagem denunciada, nunca a conversa.
- `POST /social/moderation` `{ target, targetId, action, note, days? }` → `{ status }`
  - `manter`: volta ao ar e zera as denúncias abertas; novas denúncias contam do zero.
  - `remover`: apaga ou esconde de vez. Não vale para `pessoa`.
  - `suspender`: `days` 1, 7 ou 30; a pessoa lê, mas recebe 403 `suspenso` ao publicar, comentar, escrever, criar clube ou seguir. O texto diz até quando.
  - Suspender também tira o conteúdo do ar. O prazo fica na conta (`users.suspended_until`): apagar e recriar o perfil não limpa.
  - `note` só é opcional em `manter`. A resposta da contestação chega como aviso.
  - Moderador não decide sobre si mesmo (403).
- Tudo vai para o log. Quem denunciou recebe aviso "Analisamos sua denúncia". O autor recebe aviso só em `remover` e `suspender`, com o motivo, sem saber quem denunciou.
- Denúncia nova avisa os moderadores (tipo `moderacao`).

## Contestação
- `POST /social/appeal` `{ text }` (10 a 500 caracteres), só para quem está suspenso, uma por suspensão. Aparece ao moderador como alvo `contestacao`, com `manter` = tira a suspensão e `remover` = confirma.
