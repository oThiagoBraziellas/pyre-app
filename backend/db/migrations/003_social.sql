create table social_profiles (
  user_id uuid primary key references users(id) on delete cascade,
  handle text not null unique,
  name text not null,
  bio text not null default '',
  avatar_id uuid,
  created_at timestamptz not null default now()
);
create table social_media (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  bytes bytea not null,
  ratio double precision not null
);
create table social_follows (
  follower uuid not null references users(id) on delete cascade,
  followed uuid not null references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower, followed), check (follower <> followed)
);
create table social_blocks (
  blocker uuid not null references users(id) on delete cascade,
  blocked uuid not null references users(id) on delete cascade,
  primary key (blocker, blocked), check (blocker <> blocked)
);
create table social_clubs (
  id uuid primary key,
  owner_id uuid not null references users(id) on delete cascade,
  name text not null, about text not null, city text, photo_id uuid,
  hidden_at timestamptz,
  created_at timestamptz not null default now()
);
create table social_club_members (
  club_id uuid not null references social_clubs(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (club_id, user_id)
);
create index social_club_members_user on social_club_members (user_id, club_id);
create table social_posts (
  id uuid primary key,
  author_id uuid not null references users(id) on delete cascade,
  kind text not null, text text not null default '', facts jsonb not null default '[]',
  photo_id uuid, audience text not null, club_id uuid references social_clubs(id) on delete cascade,
  hidden_at timestamptz,
  created_at timestamptz not null default now()
);
create index social_posts_feed on social_posts (created_at desc, id desc) where hidden_at is null;
create index social_posts_author on social_posts (author_id, created_at desc, id desc);
create index social_posts_club on social_posts (club_id, created_at desc, id desc);
create table social_likes (
  post_id uuid not null references social_posts(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  primary key (post_id, user_id)
);
create table social_comments (
  id uuid primary key,
  post_id uuid not null references social_posts(id) on delete cascade,
  author_id uuid not null references users(id) on delete cascade,
  text text not null, hidden_at timestamptz,
  created_at timestamptz not null default now()
);
create index social_comments_post on social_comments (post_id, created_at desc, id desc) where hidden_at is null;
create table social_messages (
  id uuid primary key,
  sender_id uuid not null references users(id) on delete cascade,
  recipient_id uuid not null references users(id) on delete cascade,
  text text not null, created_at timestamptz not null default now(), read_at timestamptz
);
create index social_messages_inbox on social_messages (recipient_id, sender_id, created_at desc, id desc);
create index social_messages_sent on social_messages (sender_id, recipient_id, created_at desc, id desc);
create table social_notices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  actor_id uuid not null references users(id) on delete cascade,
  kind text not null,
  post_id uuid references social_posts(id) on delete cascade,
  club_id uuid references social_clubs(id) on delete cascade,
  created_at timestamptz not null default now(), read_at timestamptz
);
create index social_notices_user on social_notices (user_id, created_at desc, id desc);
create table social_reports (
  reporter_id uuid not null references users(id) on delete cascade,
  target text not null, target_id uuid not null, reason text not null,
  created_at timestamptz not null default now(),
  primary key (reporter_id, target, target_id)
);
create index social_reports_target on social_reports (target, target_id);
create table social_usage (
  user_id uuid not null references users(id) on delete cascade,
  day date not null, kind text not null, count int not null,
  primary key (user_id, day, kind)
);

create function social_clear_reports() returns trigger language plpgsql as $$
begin
  delete from social_reports where target=TG_ARGV[0]
    and target_id=case when TG_ARGV[0]='pessoa' then (to_jsonb(old)->>'user_id')::uuid else (to_jsonb(old)->>'id')::uuid end;
  return old;
end $$;
create trigger social_profile_reports after delete on social_profiles for each row execute function social_clear_reports('pessoa');
create trigger social_post_reports after delete on social_posts for each row execute function social_clear_reports('post');
create trigger social_comment_reports after delete on social_comments for each row execute function social_clear_reports('comentario');
create trigger social_club_reports after delete on social_clubs for each row execute function social_clear_reports('clube');
create trigger social_message_reports after delete on social_messages for each row execute function social_clear_reports('mensagem');

create function social_clear_media() returns trigger language plpgsql as $$
declare old_id uuid;
declare new_id uuid;
begin
  old_id := (to_jsonb(old)->>TG_ARGV[0])::uuid;
  new_id := case when TG_OP='UPDATE' then (to_jsonb(new)->>TG_ARGV[0])::uuid else null end;
  if old_id is not null and old_id is distinct from new_id then
    delete from social_media where id=old_id;
  end if;
  if TG_OP='DELETE' then return old; end if;
  return new;
end $$;
create trigger social_profile_media after update of avatar_id or delete on social_profiles
  for each row execute function social_clear_media('avatar_id');
create trigger social_post_media after delete on social_posts
  for each row execute function social_clear_media('photo_id');
create trigger social_club_media after delete on social_clubs
  for each row execute function social_clear_media('photo_id');
