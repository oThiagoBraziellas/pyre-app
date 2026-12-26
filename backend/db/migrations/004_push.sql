-- Preserve keys and the old (user_id, endpoint) constraint for the API still running.
alter table push_subscriptions add column p256dh text;
alter table push_subscriptions add column auth text;
alter table push_subscriptions add column tz text not null default 'America/Sao_Paulo';
alter table push_subscriptions add column seen_at timestamptz not null default now();
update push_subscriptions set p256dh=keys->>'p256dh',auth=keys->>'auth';
-- Um endpoint só pode pertencer à última conta que o usou.
delete from push_subscriptions a using push_subscriptions b
  where a.endpoint=b.endpoint and (a.created_at,a.id)<(b.created_at,b.id);
create unique index push_subscriptions_endpoint on push_subscriptions(endpoint);
-- A versão antiga ainda usa ON CONFLICT(user_id,endpoint); transferir antes do conflito global.
create function push_transfer_legacy() returns trigger language plpgsql as $$
begin
  new.p256dh := coalesce(new.p256dh,new.keys->>'p256dh');
  new.auth := coalesce(new.auth,new.keys->>'auth');
  perform pg_advisory_xact_lock(hashtext(new.endpoint));
  update push_subscriptions set user_id=new.user_id,keys=new.keys,
    p256dh=coalesce(new.p256dh,new.keys->>'p256dh'),
    auth=coalesce(new.auth,new.keys->>'auth'),
    tz=case when new.p256dh is null then push_subscriptions.tz else new.tz end,
    seen_at=now()
    where endpoint=new.endpoint and user_id<>new.user_id;
  if found then return null; end if;
  return new;
end $$;
create trigger push_transfer_legacy_before_insert before insert on push_subscriptions
  for each row execute function push_transfer_legacy();
create function push_sync_legacy_keys() returns trigger language plpgsql as $$
begin
  new.p256dh := new.keys->>'p256dh';
  new.auth := new.keys->>'auth';
  return new;
end $$;
create trigger push_sync_legacy_keys_before_update before update of keys on push_subscriptions
  for each row execute function push_sync_legacy_keys();
create index push_subscriptions_user_seen on push_subscriptions(user_id,seen_at desc);
create table push_prefs (
  user_id uuid primary key references users(id) on delete cascade,
  off text[] not null default '{}'
);
create table push_reminders (
  user_id uuid not null references users(id) on delete cascade,
  key text not null,
  minute int not null check (minute between 0 and 1439),
  days int[] not null,
  title text not null check (char_length(title) between 1 and 60),
  body text not null check (char_length(body) <= 140),
  url text not null,
  last_sent date,
  primary key(user_id,key)
);
create table push_like_hours (
  user_id uuid not null references users(id) on delete cascade,
  post_id uuid not null references social_posts(id) on delete cascade,
  sent_at timestamptz not null default now(),
  primary key(user_id,post_id)
);
create table push_test_usage (
  user_id uuid not null references users(id) on delete cascade,
  day date not null,
  count int not null,
  primary key(user_id,day)
);
