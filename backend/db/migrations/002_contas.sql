-- PYRE: contas reais (verificação de e-mail, recuperação de senha, consentimento),
-- isolamento por usuário no banco (RLS) e cota do assistente.

alter table users
  add column email_verified_at   timestamptz,
  add column consent_at          timestamptz,
  add column consent_version     text,
  add column password_changed_at timestamptz not null default now(),
  add column last_login_at       timestamptz;

-- Contas criadas antes desta migração não passaram pela verificação: ficam como verificadas.
update users set email_verified_at = created_at where email_verified_at is null;

-- Links de uso único enviados por e-mail. Só o hash SHA-256 é guardado.
create table email_tokens (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references users(id) on delete cascade,
  purpose    text not null check (purpose in ('verify', 'reset')),
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at    timestamptz,
  created_at timestamptz not null default now()
);
create index email_tokens_user on email_tokens (user_id, purpose);

create table chat_usage (
  user_id uuid not null references users(id) on delete cascade,
  day     date not null,
  count   int  not null default 0,
  primary key (user_id, day)
);

-- Registro de ações sensíveis da conta (sem dados pessoais além do id).
create table audit_log (
  id         bigserial primary key,
  user_id    uuid,
  action     text not null,
  ip         text,
  created_at timestamptz not null default now()
);
create index audit_log_user on audit_log (user_id, created_at);

-- RLS: o papel da API só enxerga linhas do usuário definido em app.user_id na transação.
alter table docs enable row level security;
alter table applied_ops enable row level security;
create policy docs_dono on docs
  using (user_id = nullif(current_setting('app.user_id', true), '')::uuid)
  with check (user_id = nullif(current_setting('app.user_id', true), '')::uuid);
create policy applied_ops_dono on applied_ops
  using (user_id = nullif(current_setting('app.user_id', true), '')::uuid)
  with check (user_id = nullif(current_setting('app.user_id', true), '')::uuid);
