alter table users add column moderator boolean not null default false;
alter table social_profiles add column suspended_until timestamptz;
alter table users add column suspended_until timestamptz; -- guarda o prazo de quem apaga o perfil social
alter table social_messages add column hidden_at timestamptz;
alter table social_reports add column status text not null default 'aberta' check (status in ('aberta','mantida','removida'));
alter table social_reports add column decided_at timestamptz;
alter table social_reports add column decided_by uuid references users(id) on delete set null;
alter table social_reports add column note text;
alter table social_reports add column snapshot jsonb;
-- A cópia permite analisar a denúncia mesmo após a exclusão do conteúdo original.
create or replace function social_clear_reports() returns trigger language plpgsql as $$
begin
  return old;
end $$;
update social_reports r set snapshot=jsonb_build_object('author',p.author_id,'text',p.text,'photo',p.photo_id)
  from social_posts p where r.target='post' and r.target_id=p.id;
update social_reports r set snapshot=jsonb_build_object('author',p.author_id,'text',p.text)
  from social_comments p where r.target='comentario' and r.target_id=p.id;
update social_reports r set snapshot=jsonb_build_object('author',p.user_id,'text',p.bio,'photo',p.avatar_id)
  from social_profiles p where r.target='pessoa' and r.target_id=p.user_id;
update social_reports r set snapshot=jsonb_build_object('author',p.owner_id,'text',p.about,'photo',p.photo_id,'clubName',p.name)
  from social_clubs p where r.target='clube' and r.target_id=p.id;
update social_reports r set snapshot=jsonb_build_object('author',p.sender_id,'text',p.text)
  from social_messages p where r.target='mensagem' and r.target_id=p.id;
create index social_reports_queue on social_reports(status,created_at,target,target_id);
alter table social_notices alter column actor_id drop not null;
alter table social_notices add column text text;
create table social_moderation_log (
  id uuid primary key default gen_random_uuid(),
  moderator_id uuid references users(id) on delete set null,
  target text not null,
  target_id uuid not null,
  action text not null,
  note text not null,
  created_at timestamptz not null default now()
);
create table social_appeals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  suspended_until timestamptz not null,
  text text not null,
  status text not null default 'aberta' check (status in ('aberta','mantida','removida')),
  decided_at timestamptz,
  decided_by uuid references users(id) on delete set null,
  note text,
  created_at timestamptz not null default now(),
  unique(user_id,suspended_until)
);
