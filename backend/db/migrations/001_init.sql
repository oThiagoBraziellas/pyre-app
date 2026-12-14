-- PYRE: esquema inicial. Isolamento por user_id é feito na API (toda consulta filtra pelo sub do JWT).
create table users (
  id            uuid primary key default gen_random_uuid(),
  email         text not null unique check (email = lower(email)),
  password_hash text not null,
  name          text,
  created_at    timestamptz not null default now()
);

-- Documentos genéricos sincronizados (last-write-wins por updated_at).
create table docs (
  user_id    uuid    not null references users(id) on delete cascade,
  collection text    not null,
  id         text    not null,
  data       jsonb   not null default '{}'::jsonb,
  updated_at bigint  not null,          -- epoch ms do cliente
  deleted    boolean not null default false,
  server_ts  bigint  not null,          -- epoch ms do servidor (cursor do pull)
  primary key (user_id, collection, id)
);
create index docs_user_server_ts on docs (user_id, server_ts);

-- Idempotência do /sync/push.
create table applied_ops (
  user_id    uuid not null references users(id) on delete cascade,
  op_id      text not null,
  applied_at timestamptz not null default now(),
  primary key (user_id, op_id)
);

-- Tokens escopados (widget-now, sleep-intake). Só o hash SHA-256 é guardado.
create table api_tokens (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references users(id) on delete cascade,
  scope      text not null check (scope in ('widget-now', 'sleep-intake')),
  token_hash text not null unique,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);
create index api_tokens_user on api_tokens (user_id);

create table push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references users(id) on delete cascade,
  endpoint   text not null,
  keys       jsonb not null,
  created_at timestamptz not null default now(),
  unique (user_id, endpoint)
);

create table ai_usage (
  user_id uuid not null references users(id) on delete cascade,
  day     date not null,
  count   int  not null default 0,
  primary key (user_id, day)
);

create table push_usage (
  user_id uuid not null references users(id) on delete cascade,
  day     date not null,
  count   int  not null default 0,
  primary key (user_id, day)
);
