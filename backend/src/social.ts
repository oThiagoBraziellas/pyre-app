import type { Pool, PoolClient } from 'pg';
import { asUser } from './db.ts';
import { bad, HttpError, isObject, MediaResponse } from './http.ts';
import { soon } from './push.ts';

type C = Pick<PoolClient, 'query'>;
type Context = { req?: { method?: string }; url: URL; params: Record<string, string>; user: () => Promise<string>; body: (limit?: number) => Promise<unknown> };
type Handler = (c: Context) => Promise<[number, unknown]>;
type Add = (method: string, path: string, handler: Handler) => void;
type Row = Record<string, any>;
type Queue = (recipient: string, actor: string, kind: string, postId?: string | null, clubId?: string | null) => void;
type Push = (recipient: string, actor: string, kind: 'mensagem'|'comentario'|'curtida'|'seguidor'|'clube'|'moderacao', payload: { title: string; body: string; url: string; tag: string }, postId?: string) => Promise<void>;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const missing = () => new HttpError(404, 'nao_encontrado', 'Não encontrado.');
const denied = () => new HttpError(403, 'sem_permissao', 'Sem permissão.');
const field = (v: unknown, max: number, min = 0) => {
  if (typeof v !== 'string' || v.trim().length < min || v.length > max) throw bad('dados_invalidos', 'Confira os dados enviados.');
  return v.trim();
};
const id = (v: unknown) => {
  if (typeof v !== 'string' || !UUID.test(v)) throw bad('dados_invalidos', 'Identificador inválido.');
  return v;
};
const obj = (v: unknown) => {
  if (!isObject(v)) throw bad('dados_invalidos', 'Confira os dados enviados.');
  return v;
};
const on = (v: unknown) => {
  if (typeof v !== 'boolean') throw bad('dados_invalidos', 'Envie on como verdadeiro ou falso.');
  return v;
};
const path = (v: string | null) => v ? `/media/${v}` : null;
const person = (r: Row) => ({ handle: r.handle, name: r.name, avatar: path(r.avatar_id) });
const message = (r: Row, me: string) => ({ id: r.id, text: r.text, at: +new Date(r.created_at), mine: r.sender_id === me });
const comment = (r: Row, me: string) => ({ id: r.id, author: person(r), text: r.text, at: +new Date(r.created_at), mine: r.author_id === me });
const blocked = `(select 1 from social_blocks b where (b.blocker=$1 and b.blocked=p.user_id) or (b.blocker=p.user_id and b.blocked=$1))`;
const postCount = `(select count(*)::int from social_posts s left join social_clubs cl on cl.id=s.club_id
  where s.author_id=p.user_id and s.hidden_at is null and (cl.id is null or cl.hidden_at is null)
  and (s.author_id=$1 or s.audience='todos'
    or (s.audience='seguidores' and exists(select 1 from social_follows f where f.follower=$1 and f.followed=s.author_id))
    or (s.audience='clube' and exists(select 1 from social_club_members m where m.user_id=$1 and m.club_id=s.club_id))))`;
const visible = `(p.author_id=$1 or (not exists (select 1 from social_blocks b where (b.blocker=$1 and b.blocked=p.author_id) or (b.blocker=p.author_id and b.blocked=$1))
  and (p.audience='todos' or (p.audience='seguidores' and exists(select 1 from social_follows f where f.follower=$1 and f.followed=p.author_id))
  or (p.audience='clube' and exists(select 1 from social_club_members m where m.user_id=$1 and m.club_id=p.club_id)))))`;
const postSelect = `select p.*, sp.handle, sp.name, sp.avatar_id, sc.name club_name, med.ratio,
  (select count(*)::int from social_likes l where l.post_id=p.id and not exists(select 1 from social_blocks b
    where (b.blocker=$1 and b.blocked=l.user_id) or (b.blocker=l.user_id and b.blocked=$1))) likes,
  (select count(*)::int from social_comments cm where cm.post_id=p.id and cm.hidden_at is null
    and not exists(select 1 from social_blocks b where (b.blocker=$1 and b.blocked=cm.author_id) or (b.blocker=cm.author_id and b.blocked=$1))) comments,
  exists(select 1 from social_likes l where l.post_id=p.id and l.user_id=$1) i_like
  from social_posts p join social_profiles sp on sp.user_id=p.author_id
  left join social_clubs sc on sc.id=p.club_id left join social_media med on med.id=p.photo_id`;
const post = (r: Row, me: string) => ({ id: r.id, author: person(r), kind: r.kind, text: r.text,
  photo: path(r.photo_id), photoRatio: r.ratio ?? null, facts: r.facts,
  club: r.club_id ? { id: r.club_id, name: r.club_name } : null,
  audience: r.audience, at: +new Date(r.created_at), likes: r.likes,
  comments: r.comments, iLike: r.i_like, mine: r.author_id === me });
const cursor = (r: Row) => Buffer.from(`${new Date(r.created_at).toISOString()}|${r.id}`).toString('base64url');
function before(raw: string | null) {
  if (!raw) return null;
  try {
    const s = Buffer.from(raw, 'base64url').toString();
    const [date, uid] = s.split('|');
    if (!date || !uid || !UUID.test(uid) || !Number.isFinite(Date.parse(date))) throw Error();
    return [date, uid];
  } catch { throw bad('cursor_invalido', 'Página inválida.'); }
}
function page(rows: Row[], map: (r: Row) => unknown) {
  const shown = rows.slice(0, 20);
  return { items: shown.map(map), next: rows.length > 20 ? cursor(shown[19]!) : null };
}
async function profile(c: C, me: string, who: string, strict = true) {
  const r = await c.query(`select p.*, (select count(*)::int from social_follows where followed=p.user_id) followers,
    (select count(*)::int from social_follows where follower=p.user_id) following,
    ${postCount} posts,
    exists(select 1 from social_follows where follower=$1 and followed=p.user_id) i_follow,
    (exists(select 1 from social_follows where follower=p.user_id and followed=$1)
      or exists(select 1 from social_messages where sender_id=p.user_id and recipient_id=$1)) can_message
    from social_profiles p where ${UUID.test(who) ? 'p.user_id' : 'p.handle'}=$2 and (p.user_id=$1 or not exists ${blocked})`, [me, who]);
  const x = r.rows[0];
  if (!x && strict) throw missing();
  return x;
}
const profileJson = (r: Row, me: string) => ({ ...person(r), bio: r.bio, followers: r.followers,
  following: r.following, posts: r.posts, isMe: r.user_id === me, iFollow: r.i_follow, canMessage: r.user_id !== me && r.can_message });
async function requireProfile(c: C, me: string) {
  if (!(await c.query('select 1 from social_profiles where user_id=$1', [me])).rowCount)
    throw new HttpError(403, 'sem_perfil', 'Crie seu perfil social primeiro.');
}
async function quota(c: C, me: string, kind: string, max: number) {
  const r = await c.query(`insert into social_usage(user_id,day,kind,count)
    values($1,(now() at time zone 'America/Sao_Paulo')::date,$2,1)
    on conflict(user_id,day,kind) do update set count=social_usage.count+1
    where social_usage.count < $3 returning count`, [me, kind, max]);
  if (!r.rowCount) throw new HttpError(429, 'limite_diario', 'Limite diário atingido.');
}
async function notice(c: C, recipient: string, actor: string, kind: string, postId: string | null = null, clubId: string | null = null, queue?: Queue) {
  if (recipient === actor) return;
  // Curtir e descurtir (ou seguir, ou entrar no clube) de novo não repete a notificação.
  if (kind !== 'comentario') await c.query(`delete from social_notices where user_id=$1 and actor_id=$2 and kind=$3
    and post_id is not distinct from $4 and club_id is not distinct from $5`, [recipient, actor, kind, postId, clubId]);
  await c.query('insert into social_notices(user_id,actor_id,kind,post_id,club_id) values($1,$2,$3,$4,$5)', [recipient, actor, kind, postId, clubId]);
  queue?.(recipient, actor, kind, postId, clubId);
}
async function getPost(c: C, me: string, uid: string) {
  const r = await c.query(`${postSelect} where p.id=$2 and p.hidden_at is null and (sc.id is null or sc.hidden_at is null) and ${visible}`, [me, uid]);
  if (!r.rowCount) throw missing();
  return r.rows[0]!;
}
async function club(c: C, me: string, uid: string) {
  const r = await c.query(`select cl.*, (select count(*)::int from social_club_members m where m.club_id=cl.id
      and (m.user_id=$1 or not exists(select 1 from social_blocks b where (b.blocker=$1 and b.blocked=m.user_id) or (b.blocker=m.user_id and b.blocked=$1)))) members,
    exists(select 1 from social_club_members where club_id=cl.id and user_id=$1) i_am_in
    from social_clubs cl where cl.id=$2 and cl.hidden_at is null`, [me, uid]);
  if (!r.rowCount) throw missing();
  if (r.rows[0]!.owner_id !== me && (await c.query('select 1 from social_blocks where (blocker=$1 and blocked=$2) or (blocker=$2 and blocked=$1)', [me, r.rows[0]!.owner_id])).rowCount) throw missing();
  return r.rows[0]!;
}
const clubJson = (r: Row, me: string) => ({ id: r.id, name: r.name, about: r.about, city: r.city,
  photo: path(r.photo_id), members: r.members, iAmIn: r.i_am_in, mine: r.owner_id === me });
export async function leaveSocialInTransaction(c: C, me: string) {
  const owned = (await c.query('select id from social_clubs where owner_id=$1 for update', [me])).rows;
  for (const cl of owned) {
    const next = await c.query('select user_id from social_club_members where club_id=$1 and user_id<>$2 order by joined_at,user_id limit 1', [cl.id, me]);
    if (next.rowCount) await c.query('update social_clubs set owner_id=$2 where id=$1', [cl.id, next.rows[0]!.user_id]);
    else await c.query('delete from social_clubs where id=$1', [cl.id]);
  }
  await c.query(`delete from social_moderation_log l where (l.target='pessoa' and l.target_id=$1)
    or exists(select 1 from social_reports r where r.target=l.target and r.target_id=l.target_id and r.snapshot->>'author'=$2)
    or (l.target='post' and l.target_id in (select id from social_posts where author_id=$1))
    or (l.target='comentario' and l.target_id in (select id from social_comments where author_id=$1))
    or (l.target='clube' and l.target_id in (select id from social_clubs where owner_id=$1))
    or (l.target='mensagem' and l.target_id in (select id from social_messages where sender_id=$1))
    or (l.target='contestacao' and l.target_id in (select id from social_appeals where user_id=$1))`,[me,me]);
  await c.query(`delete from social_reports where snapshot->>'author'=$2
    or (target='pessoa' and target_id=$1)
    or (target='post' and target_id in (select id from social_posts where author_id=$1))
    or (target='comentario' and target_id in (select id from social_comments where author_id=$1))
    or (target='mensagem' and target_id in (select id from social_messages where sender_id=$1))
    or (target='clube' and target_id in (select id from social_clubs where owner_id=$1))
    or (target='contestacao' and target_id in (select id from social_appeals where user_id=$1))`, [me,me]);
  await c.query('delete from social_appeals where user_id=$1', [me]);
  // Sair e voltar não apaga a suspensão: o prazo fica na conta.
  await c.query('update users set suspended_until=(select suspended_until from social_profiles where user_id=$1 and suspended_until>now()) where id=$1', [me]);
  await c.query('delete from social_profiles where user_id=$1', [me]);
  for (const table of ['social_follows', 'social_blocks'])
    await c.query(`delete from ${table} where ${table === 'social_follows' ? 'follower=$1 or followed=$1' : 'blocker=$1 or blocked=$1'}`, [me]);
  await c.query('delete from social_posts where author_id=$1', [me]);
  await c.query('delete from social_comments where author_id=$1', [me]);
  await c.query('delete from social_messages where sender_id=$1 or recipient_id=$1', [me]);
  await c.query('delete from social_notices where user_id=$1 or actor_id=$1', [me]);
  await c.query('delete from social_club_members where user_id=$1', [me]);
  await c.query('delete from social_likes where user_id=$1', [me]);
  await c.query('delete from social_reports where reporter_id=$1', [me]);
  await c.query('delete from social_usage where user_id=$1', [me]);
  await c.query('delete from social_media where user_id=$1', [me]);
}
export async function leaveSocial(pool: Pool, me: string) { return asUser(pool, me, (c) => leaveSocialInTransaction(c, me)); }

/** Confere a estrutura JPEG e remove todos os metadados APP1–APP15 e COM. */
export function cleanJpeg(input: Buffer) {
  if (input.length < 4 || input.length > 1_500_000 || input[0] !== 0xff || input[1] !== 0xd8)
    throw bad('foto_invalida', 'Envie um JPEG válido de até 1,5 MB.');
  const parts = [input.subarray(0, 2)];
  let pos = 2, width = 0, height = 0, ended = false;
  while (pos < input.length) {
    if (input[pos] !== 0xff) break;
    const start = pos++;
    while (input[pos] === 0xff) pos++;
    const marker = input[pos++];
    if (marker === undefined || marker === 0x00) break;
    if (marker === 0xd9) { parts.push(input.subarray(start, pos)); ended = pos === input.length; break; }
    if (marker === 0xda) {
      if (pos + 2 > input.length) break;
      const len = input.readUInt16BE(pos);
      if (len < 2 || pos + len > input.length) break;
      // Dentro do scan, FF00 e marcadores de reinício são dados; outros marcadores iniciam novo segmento.
      let scan = pos + len;
      while (scan < input.length - 1) {
        if (input[scan] !== 0xff) { scan++; continue; }
        let next = scan + 1;
        while (input[next] === 0xff) next++;
        if (input[next] === 0x00 || (input[next]! >= 0xd0 && input[next]! <= 0xd7)) { scan = next + 1; continue; }
        break;
      }
      if (scan >= input.length - 1) break;
      parts.push(input.subarray(start, scan));
      pos = scan;
      continue;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { parts.push(input.subarray(start, pos)); continue; }
    if (pos + 2 > input.length) break;
    const len = input.readUInt16BE(pos);
    if (len < 2 || pos + len > input.length) break;
    if ([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)) {
      if (len < 7) break;
      height = input.readUInt16BE(pos + 3); width = input.readUInt16BE(pos + 5);
    }
    const end = pos + len;
    if (!(marker >= 0xe1 && marker <= 0xef) && marker !== 0xfe) parts.push(input.subarray(start, end));
    pos = end;
  }
  if (!ended || !width || !height || width > 10000 || height > 10000)
    throw bad('foto_invalida', 'JPEG inválido.');
  return { bytes: Buffer.concat(parts), ratio: width / height };
}
async function photo(c: C, me: string, raw: unknown) {
  const b = obj(raw);
  if (typeof b.base64 !== 'string' || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(b.base64)
    || b.base64.length > 2_000_000) throw bad('foto_invalida', 'Foto inválida.');
  const clean = cleanJpeg(Buffer.from(b.base64, 'base64'));
  const r = await c.query('insert into social_media(user_id,bytes,ratio) values($1,$2,$3) returning id', [me, clean.bytes, clean.ratio]);
  return r.rows[0]!.id as string;
}
function listCursor(url: URL) { return before(url.searchParams.get('before')); }
function listParams(url: URL) {
  const cur = listCursor(url);
  return [cur?.[0] ?? null, cur?.[1] ?? null];
}

export function registerSocial(add: Add, pool: Pool, push?: Push) {
  const dispatch = async (recipient: string, actor: string, kind: string, postId?: string | null, clubId?: string | null) => {
    if (!push) return;
    const r = await pool.query('select handle,name from social_profiles where user_id=$1',[actor]);
    const who = r.rows[0];
    if (!who && kind !== 'moderacao') return;
    const payload = kind === 'mensagem' ? {title:who.name,body:'Mandou uma mensagem',url:`/conversa/${who.handle}`,tag:`mensagem:${who.handle}`}
      : kind === 'comentario' || kind === 'curtida' ? {title:who.name,body:kind === 'comentario' ? 'Comentou sua publicação' : 'Curtiu sua publicação',url:`/post/${postId}`,tag:`post:${postId}`}
      : kind === 'seguidor' ? {title:who.name,body:'Começou a seguir você',url:`/pessoa/${who.handle}`,tag:'seguidor'}
      : kind === 'clube' ? {title:who.name,body:'Entrou no seu clube',url:`/clube/${clubId}`,tag:`clube:${clubId}`}
      : {title:'PYRE',body:'Nova denúncia',url:'/moderacao',tag:'moderacao'};
    await push(recipient,actor,kind as Parameters<Push>[2],payload,postId ?? undefined);
  };
  const run = (fn: (c: C, me: string, ctx: Context, queue: Queue) => Promise<[number, unknown]>, needsProfile = true): Handler =>
    async (ctx) => {
      const me = await ctx.user();
      let body: Promise<unknown> | undefined;
      const once: Context = { ...ctx, body: (limit) => (body ??= ctx.body(limit)) };
      let events: (() => Promise<void>)[] = [];
      const queue: Queue = (recipient, actor, kind, postId, clubId) => {
        events.push(() => dispatch(recipient, actor, kind, postId, clubId));
      };
      const work = () => asUser(pool, me, async (c) => {
        if (needsProfile) await requireProfile(c, me);
        const path = ctx.url.pathname.replace(/^\/v1(?=\/)/,'');
        if (ctx.req?.method === 'POST' && /^\/social\/(posts$|posts\/[^/]+\/comments$|chats\/[^/]+$|clubs$|people\/[^/]+\/follow$)/.test(path)) {
          const s = await c.query('select suspended_until from social_profiles where user_id=$1',[me]);
          const until = s.rows[0]?.suspended_until;
          if (until && +new Date(until)>Date.now()) throw new HttpError(403,'suspenso',`Conta suspensa até ${new Date(until).toLocaleDateString('pt-BR',{day:'numeric',month:'long',timeZone:'America/Sao_Paulo'})}.`);
        }
        return fn(c, me, once, queue);
      });
      // Dois envios juntos com o mesmo id: o segundo refaz a consulta e devolve o que o primeiro gravou.
      const result = await work().catch((e) => { if ((e as { code?: string }).code !== '23505') throw e; events=[]; return work(); });
      await soon(events.map((send) => send()));
      return result;
    };
  const ok = (v: unknown): [number, unknown] => [200, v];

  add('GET', '/media/:id', async (ctx) => {
    const r = await pool.query('select bytes from social_media where id=$1', [id(ctx.params.id)]);
    if (!r.rowCount) throw missing();
    return [200, new MediaResponse(r.rows[0]!.bytes)];
  });
  add('GET', '/social/me', run(async (c, me) => {
    const p = await profile(c, me, me, false);
    const r = await c.query(`select
      (select count(*)::int from social_messages m where m.recipient_id=$1 and m.read_at is null and m.hidden_at is null and not exists(select 1 from social_blocks b
        where (b.blocker=$1 and b.blocked=m.sender_id) or (b.blocker=m.sender_id and b.blocked=$1))) messages,
      (select count(*)::int from social_notices where user_id=$1 and read_at is null) notices,
      (select count(*)::int from (select target,target_id from social_reports where status='aberta' group by target,target_id) x) reports,
      (select moderator from users where id=$1) moderator`, [me]);
    const { moderator, reports, ...unread } = r.rows[0];
    if (moderator) unread.reports=reports;
    return ok({ profile: p ? profileJson(p, me) : null, unread, moderator, suspendedUntil: p?.suspended_until ? +new Date(p.suspended_until) : null });
  }, false));
  add('POST', '/social/me', run(async (c, me, ctx) => {
    const b = obj(await ctx.body(3_000_000));
    const handle = field(b.handle, 24, 3);
    if (!/^[a-z0-9_.]{3,24}$/.test(handle) || ['pyre','admin','suporte','oficial'].includes(handle))
      throw bad('handle_invalido', 'Escolha outro identificador.');
    const name = field(b.name, 40, 1), bio = field(b.bio, 160);
    const exists = await c.query('select 1 from social_profiles where user_id=$1', [me]);
    if (!exists.rowCount && b.accept !== true) throw bad('aceite_obrigatorio', 'Aceite participar da comunidade.');
    const avatar = b.avatar === undefined ? undefined : b.avatar === null ? null : await photo(c, me, b.avatar);
    try {
      await c.query(`insert into social_profiles(user_id,handle,name,bio,avatar_id,suspended_until) values($1,$2,$3,$4,$5,(select suspended_until from users where id=$1))
        on conflict(user_id) do update set handle=$2,name=$3,bio=$4,avatar_id=coalesce($5,social_profiles.avatar_id)`,
        [me, handle, name, bio, avatar ?? null]);
      if (b.avatar === null) await c.query('update social_profiles set avatar_id=null where user_id=$1', [me]);
    } catch (e) {
      if ((e as {code?: string}).code === '23505') throw new HttpError(409, 'handle_em_uso', 'Identificador já em uso.');
      throw e;
    }
    return ok({ profile: profileJson(await profile(c, me, me), me) });
  }, false));
  add('DELETE', '/social/me', run(async (c, me) => { await leaveSocialInTransaction(c, me); return ok({ left: true }); }));
  add('GET', '/social/feed', run(async (c, me, ctx) => {
    const scope = ctx.url.searchParams.get('scope') ?? 'explorar';
    if (!['explorar','seguindo','clubes'].includes(scope)) throw bad('dados_invalidos', 'Feed inválido.');
    const kind = ctx.url.searchParams.get('kind');
    if (kind && !['treino','corrida','refeicao','estudo','sono','livre'].includes(kind)) throw bad('dados_invalidos', 'Tipo inválido.');
    const clubId = scope === 'clubes' && ctx.url.searchParams.get('club') ? id(ctx.url.searchParams.get('club')) : null;
    const [date, uid] = listParams(ctx.url);
    const condition = scope === 'explorar' ? "p.audience='todos'" : scope === 'seguindo'
      ? `(p.author_id=$1 or exists(select 1 from social_follows f where f.follower=$1 and f.followed=p.author_id)) and p.audience in ('todos','seguidores')`
      : `p.audience='clube' and exists(select 1 from social_club_members m where m.user_id=$1 and m.club_id=p.club_id)`;
    const r = await c.query(`${postSelect} where p.hidden_at is null and (sc.id is null or sc.hidden_at is null) and ${visible} and (${condition})
      and ($2::text is null or p.kind=$2) and ($3::timestamptz is null or (p.created_at,p.id)<($3::timestamptz,$4::uuid))
        and ($5::uuid is null or p.club_id=$5)
      order by p.created_at desc,p.id desc limit 21`, [me, kind, date, uid, clubId]);
    const p = page(r.rows, (x) => post(x, me)); return ok({ posts: p.items, next: p.next });
  }));
  add('GET', '/social/people', run(async (c, me, ctx) => {
    const q = field(ctx.url.searchParams.get('q') ?? '', 40).toLowerCase();
    const r = await c.query(`select p.*, (select count(*)::int from social_follows where followed=p.user_id) followers,
      (select count(*)::int from social_follows where follower=p.user_id) following,
      ${postCount} posts,
      exists(select 1 from social_follows where follower=$1 and followed=p.user_id) i_follow,
      (exists(select 1 from social_follows where follower=p.user_id and followed=$1) or exists(select 1 from social_messages where sender_id=p.user_id and recipient_id=$1)) can_message
      from social_profiles p where p.user_id<>$1 and not exists ${blocked}
      and ($2='' or p.handle ilike '%'||$2||'%' or p.name ilike '%'||$2||'%')
      order by (select max(s.created_at) from social_posts s left join social_clubs cl on cl.id=s.club_id
        where s.author_id=p.user_id and s.hidden_at is null and (cl.id is null or cl.hidden_at is null)
        and (s.audience='todos' or (s.audience='seguidores' and exists(select 1 from social_follows f where f.follower=$1 and f.followed=s.author_id))
          or (s.audience='clube' and exists(select 1 from social_club_members m where m.user_id=$1 and m.club_id=s.club_id)))) desc nulls last,p.handle limit 30`, [me, q]);
    return ok({ people: r.rows.map((x) => profileJson(x, me)) });
  }));
  add('GET', '/social/people/:handle', run(async (c, me, ctx) => {
    const p = await profile(c, me, ctx.params.handle ?? '');
    const [date, uid] = listParams(ctx.url);
    const r = await c.query(`${postSelect} where p.author_id=$2 and p.hidden_at is null and (sc.id is null or sc.hidden_at is null) and ${visible}
      and ($3::timestamptz is null or (p.created_at,p.id)<($3::timestamptz,$4::uuid))
      order by p.created_at desc,p.id desc limit 21`, [me, p.user_id, date, uid]);
    const list = page(r.rows, (x) => post(x, me));
    return ok({ profile: profileJson(p, me), posts: list.items, next: list.next });
  }));
  add('POST', '/social/people/:handle/follow', run(async (c, me, ctx, queue) => {
    const b = obj(await ctx.body()), target = await profile(c, me, ctx.params.handle ?? '');
    if (target.user_id === me) throw denied();
    if (on(b.on)) {
      const added = await c.query('insert into social_follows(follower,followed) values($1,$2) on conflict do nothing', [me, target.user_id]);
      if (added.rowCount) {
        await quota(c, me, 'follows', 200);
        await notice(c, target.user_id, me, 'seguidor', null, null, queue);
      }
    } else await c.query('delete from social_follows where follower=$1 and followed=$2', [me, target.user_id]);
    return ok({ profile: profileJson(await profile(c, me, ctx.params.handle ?? ''), me) });
  }));
  add('POST', '/social/people/:handle/block', run(async (c, me, ctx) => {
    const b = obj(await ctx.body());
    const target = await c.query('select user_id from social_profiles where handle=$1 and user_id<>$2', [ctx.params.handle, me]);
    if (!target.rowCount) throw missing();
    const who = target.rows[0]!.user_id;
    if ((await c.query('select 1 from social_blocks where blocker=$1 and blocked=$2', [who, me])).rowCount) throw missing();
    if (on(b.on)) {
      await c.query('insert into social_blocks(blocker,blocked) values($1,$2) on conflict do nothing', [me, who]);
      await c.query('delete from social_follows where (follower=$1 and followed=$2) or (follower=$2 and followed=$1)', [me, who]);
      await c.query('delete from social_notices where (user_id=$1 and actor_id=$2) or (user_id=$2 and actor_id=$1)', [me, who]);
    } else await c.query('delete from social_blocks where blocker=$1 and blocked=$2', [me, who]);
    return ok({ on: b.on });
  }));
  add('GET', '/social/blocked', run(async (c, me) => {
    const r = await c.query('select p.* from social_blocks b join social_profiles p on p.user_id=b.blocked where b.blocker=$1 order by p.handle', [me]);
    return ok({ people: r.rows.map(person) });
  }));
  add('POST', '/social/posts', run(async (c, me, ctx) => {
    const b = obj(await ctx.body(3_000_000));
    const uid = id(b.id);
    const existing = await c.query('select author_id from social_posts where id=$1', [uid]);
    if (existing.rowCount) {
      if (existing.rows[0]!.author_id !== me) throw missing();
      return ok({ post: post(await getPost(c, me, uid), me) });
    }
    const kind = b.kind, audience = b.audience;
    if (!['treino','corrida','refeicao','estudo','sono','livre'].includes(kind as string) || !['todos','seguidores','clube'].includes(audience as string))
      throw bad('dados_invalidos', 'Tipo ou público inválido.');
    const text = field(b.text, 1000), facts = b.facts ?? [];
    if (!Array.isArray(facts) || facts.length > 4 || !facts.every((x) => isObject(x) && typeof x.label === 'string' && x.label.length <= 24 && typeof x.value === 'string' && x.value.length <= 24))
      throw bad('dados_invalidos', 'Dados do post inválidos.');
    if (!text && !b.photo) throw bad('dados_invalidos', 'Escreva algo ou envie uma foto.');
    const clubId = audience === 'clube' ? id(b.clubId) : null;
    if (clubId) {
      const member = await c.query('select 1 from social_club_members m join social_clubs cl on cl.id=m.club_id where m.club_id=$1 and m.user_id=$2 and cl.hidden_at is null', [clubId, me]);
      if (!member.rowCount) throw denied();
    }
    await quota(c, me, 'posts', 20);
    const photoId = b.photo ? await photo(c, me, b.photo) : null;
    await c.query(`insert into social_posts(id,author_id,kind,text,facts,photo_id,audience,club_id) values($1,$2,$3,$4,$5,$6,$7,$8)`,
      [uid, me, kind, text, JSON.stringify(facts.map((x) => ({ label: x.label, value: x.value }))), photoId, audience, clubId]);
    return [201, { post: post(await getPost(c, me, uid), me) }];
  }));
  add('GET', '/social/posts/:id', run(async (c, me, ctx) => ok({ post: post(await getPost(c, me, id(ctx.params.id)), me) })));
  add('DELETE', '/social/posts/:id', run(async (c, me, ctx) => {
    const p = await getPost(c, me, id(ctx.params.id));
    if (p.author_id !== me) throw missing();
    await c.query('delete from social_posts where id=$1', [p.id]);
    return ok({ deleted: true });
  }));
  add('POST', '/social/posts/:id/like', run(async (c, me, ctx, queue) => {
    const p = await getPost(c, me, id(ctx.params.id)), b = obj(await ctx.body());
    if (on(b.on)) {
      const r = await c.query('insert into social_likes(post_id,user_id) values($1,$2) on conflict do nothing returning post_id', [p.id, me]);
      if (r.rowCount) await notice(c, p.author_id, me, 'curtida', p.id, null, queue);
    } else await c.query('delete from social_likes where post_id=$1 and user_id=$2', [p.id, me]);
    const n = await c.query(`select count(*)::int likes, bool_or(l.user_id=$2) i_like from social_likes l where l.post_id=$1
      and not exists(select 1 from social_blocks b where (b.blocker=$2 and b.blocked=l.user_id) or (b.blocker=l.user_id and b.blocked=$2))`, [p.id, me]);
    return ok({ likes: n.rows[0]!.likes, iLike: n.rows[0]!.i_like ?? false });
  }));
  add('GET', '/social/posts/:id/comments', run(async (c, me, ctx) => {
    const p = await getPost(c, me, id(ctx.params.id)), [date, uid] = listParams(ctx.url);
    const r = await c.query(`select cm.*,sp.handle,sp.name,sp.avatar_id from social_comments cm
      join social_profiles sp on sp.user_id=cm.author_id where cm.post_id=$2 and cm.hidden_at is null
      and not exists(select 1 from social_blocks b where (b.blocker=$1 and b.blocked=cm.author_id) or (b.blocker=cm.author_id and b.blocked=$1))
      and ($3::timestamptz is null or (cm.created_at,cm.id)<($3::timestamptz,$4::uuid))
      order by cm.created_at desc,cm.id desc limit 21`, [me, p.id, date, uid]);
    const list = page(r.rows, (x) => comment(x, me)); return ok({ comments: list.items, next: list.next });
  }));
  add('POST', '/social/posts/:id/comments', run(async (c, me, ctx, queue) => {
    const p = await getPost(c, me, id(ctx.params.id)), b = obj(await ctx.body());
    const uid = id(b.id);
    const prior = await c.query('select author_id,post_id from social_comments where id=$1', [uid]);
    if (prior.rowCount && (prior.rows[0]!.author_id !== me || prior.rows[0]!.post_id !== p.id)) throw missing();
    if (!prior.rowCount) {
      const text = field(b.text, 500, 1);
      await quota(c, me, 'comments', 200);
      await c.query('insert into social_comments(id,post_id,author_id,text) values($1,$2,$3,$4)', [uid, p.id, me, text]);
      await notice(c, p.author_id, me, 'comentario', p.id, null, queue);
    }
    const r = await c.query('select cm.*,sp.handle,sp.name,sp.avatar_id from social_comments cm join social_profiles sp on sp.user_id=cm.author_id where cm.id=$1', [uid]);
    return [prior.rowCount ? 200 : 201, { comment: comment(r.rows[0]!, me) }];
  }));
  add('DELETE', '/social/comments/:id', run(async (c, me, ctx) => {
    const r = await c.query('select cm.*,p.author_id post_author from social_comments cm join social_posts p on p.id=cm.post_id where cm.id=$1', [id(ctx.params.id)]);
    if (!r.rowCount || (r.rows[0]!.author_id !== me && r.rows[0]!.post_author !== me)) throw missing();
    await c.query('delete from social_comments where id=$1', [ctx.params.id]);
    return ok({ deleted: true });
  }));
  add('POST', '/social/report', run(async (c, me, ctx, queue) => {
    const b = obj(await ctx.body()), target = b.target;
    if (!['post','comentario','pessoa','clube','mensagem'].includes(target as string)) throw bad('dados_invalidos', 'Denúncia inválida.');
    const uid = target === 'pessoa' ? field(b.id, 24, 3) : id(b.id), reason = field(b.reason, 500, 1);
    let exists = false;
    if (target === 'post') { await getPost(c, me, uid); exists = true; }
    if (target === 'comentario') {
      const r = await c.query('select post_id from social_comments where id=$1 and hidden_at is null', [uid]);
      if (r.rowCount) { await getPost(c, me, r.rows[0]!.post_id); exists = true; }
    }
    const reportedPerson = target === 'pessoa' ? await profile(c, me, uid, false) : null;
    if (target === 'pessoa') exists = !!reportedPerson;
    if (target === 'clube') { await club(c, me, uid); exists = true; }
    if (target === 'mensagem') {
      const r = await c.query(`select m.id from social_messages m where m.id=$2 and (m.sender_id=$1 or m.recipient_id=$1)
        and not exists(select 1 from social_blocks b where (b.blocker=$1 and b.blocked=case when m.sender_id=$1 then m.recipient_id else m.sender_id end)
          or (b.blocked=$1 and b.blocker=case when m.sender_id=$1 then m.recipient_id else m.sender_id end))`, [me, uid]);
      exists = !!r.rowCount;
    }
    if (!exists) throw missing();
    const targetId = reportedPerson?.user_id ?? uid;
    const snapshotQuery = target === 'post' ? 'select author_id author,text,photo_id photo from social_posts where id=$1'
      : target === 'comentario' ? 'select author_id author,text,null::uuid photo from social_comments where id=$1'
      : target === 'pessoa' ? 'select user_id author,bio text,avatar_id photo from social_profiles where user_id=$1'
      : target === 'clube' ? 'select owner_id author,about text,photo_id photo,name club_name from social_clubs where id=$1'
      : 'select sender_id author,text,null::uuid photo from social_messages where id=$1';
    const source = (await c.query(snapshotQuery,[targetId])).rows[0];
    if (!source) throw missing();
    const snapshot = {author:source.author,text:source.text,photo:source.photo,clubName:source.club_name ?? null};
    await c.query('select pg_advisory_xact_lock(hashtext($1),hashtext($2))', [target, targetId]);
    const inserted = await c.query(`insert into social_reports(reporter_id,target,target_id,reason,snapshot) values($1,$2,$3,$4,$5)
      on conflict(reporter_id,target,target_id) do update set reason=$4,snapshot=$5,status='aberta',decided_at=null,decided_by=null,note=null
      where social_reports.status<>'aberta' returning target_id`, [me, target, targetId, reason, snapshot]);
    if (inserted.rowCount) {
      const mods=await c.query('select id from users where moderator and id<>$1',[me]);
      for (const mod of mods.rows) {
        await c.query("insert into social_notices(user_id,actor_id,kind,text) values($1,null,'moderacao','Nova denúncia')",[mod.id]);
        queue(mod.id,me,'moderacao');
      }
    }
    if (inserted.rowCount && ['post','comentario','clube'].includes(target as string)) {
      const count = await c.query("select count(*)::int n from social_reports where target=$1 and target_id=$2 and status='aberta'", [target, targetId]);
      if (count.rows[0]!.n >= 3) {
        const table = target === 'post' ? 'social_posts' : target === 'comentario' ? 'social_comments' : 'social_clubs';
        await c.query(`update ${table} set hidden_at=coalesce(hidden_at,now()) where id=$1`, [targetId]);
      }
    }
    return ok({ received: true });
  }));
  add('GET', '/social/clubs', run(async (c, me, ctx) => {
    const q = field(ctx.url.searchParams.get('q') ?? '', 40), mine = ctx.url.searchParams.get('mine') === '1';
    const r = await c.query(`select cl.*,count(m.user_id)::int members,
      bool_or(m.user_id=$1) i_am_in from social_clubs cl left join social_club_members m on m.club_id=cl.id
        and (m.user_id=$1 or not exists(select 1 from social_blocks b where (b.blocker=$1 and b.blocked=m.user_id) or (b.blocker=m.user_id and b.blocked=$1)))
      where cl.hidden_at is null and ($2='' or cl.name ilike '%'||$2||'%')
      and (not $3::boolean or exists(select 1 from social_club_members x where x.club_id=cl.id and x.user_id=$1))
      and not exists(select 1 from social_blocks b where (b.blocker=$1 and b.blocked=cl.owner_id) or (b.blocker=cl.owner_id and b.blocked=$1))
      group by cl.id order by members desc,cl.created_at desc limit 50`, [me, q, mine]);
    return ok({ clubs: r.rows.map((x) => clubJson(x, me)) });
  }));
  add('POST', '/social/clubs', run(async (c, me, ctx) => {
    const b = obj(await ctx.body(3_000_000)), uid = id(b.id);
    const name = field(b.name, 40, 3), about = field(b.about, 200), city = b.city == null ? null : field(b.city, 40);
    const prior = await c.query('select owner_id from social_clubs where id=$1', [uid]);
    if (prior.rowCount) {
      if (prior.rows[0]!.owner_id !== me) throw missing();
      return ok({ club: clubJson(await club(c, me, uid), me) });
    }
    await c.query('select user_id from social_profiles where user_id=$1 for update', [me]);
    const n = await c.query('select count(*)::int n from social_clubs where owner_id=$1', [me]);
    if (n.rows[0]!.n >= 5) throw new HttpError(429, 'limite_clubes', 'Você já criou cinco clubes.');
    const photoId = b.photo ? await photo(c, me, b.photo) : null;
    await c.query('insert into social_clubs(id,owner_id,name,about,city,photo_id) values($1,$2,$3,$4,$5,$6)', [uid, me, name, about, city, photoId]);
    await c.query('insert into social_club_members(club_id,user_id) values($1,$2)', [uid, me]);
    return [201, { club: clubJson(await club(c, me, uid), me) }];
  }));
  add('GET', '/social/clubs/:id', run(async (c, me, ctx) => {
    const cl = await club(c, me, id(ctx.params.id));
    const members = await c.query(`select p.* from social_club_members m join social_profiles p on p.user_id=m.user_id
      where m.club_id=$2 and (m.user_id=$1 or not exists ${blocked}) order by m.joined_at,m.user_id`, [me, cl.id]);
    const ranking = await c.query(`select p.*,count(distinct (sp.created_at at time zone 'America/Sao_Paulo')::date)::int days
      from social_posts sp join social_profiles p on p.user_id=sp.author_id
      join social_club_members member on member.club_id=sp.club_id and member.user_id=sp.author_id
      where sp.club_id=$2 and sp.kind in ('treino','corrida') and sp.hidden_at is null
      and (sp.created_at at time zone 'America/Sao_Paulo')::date >= date_trunc('week',now() at time zone 'America/Sao_Paulo')::date
      and (sp.created_at at time zone 'America/Sao_Paulo')::date < date_trunc('week',now() at time zone 'America/Sao_Paulo')::date+7
      and (p.user_id=$1 or not exists ${blocked})
      group by p.user_id order by days desc,p.handle`, [me, cl.id]);
    return ok({ club: clubJson(cl, me), ranking: ranking.rows.map((x) => ({ person: person(x), days: x.days })), members: members.rows.map(person) });
  }));
  add('POST', '/social/clubs/:id/join', run(async (c, me, ctx, queue) => {
    const cl = await club(c, me, id(ctx.params.id)), b = obj(await ctx.body());
    if ((await c.query('select 1 from social_blocks where (blocker=$1 and blocked=$2) or (blocker=$2 and blocked=$1)', [me, cl.owner_id])).rowCount) throw missing();
    if (on(b.on)) {
      const r = await c.query('insert into social_club_members(club_id,user_id) values($1,$2) on conflict do nothing returning club_id', [cl.id, me]);
      if (r.rowCount) await notice(c, cl.owner_id, me, 'clube', null, cl.id, queue);
    } else {
      if (cl.owner_id === me) throw denied();
      await c.query('delete from social_club_members where club_id=$1 and user_id=$2', [cl.id, me]);
    }
    return ok({ club: clubJson(await club(c, me, cl.id), me) });
  }));
  add('DELETE', '/social/clubs/:id', run(async (c, me, ctx) => {
    const cl = await club(c, me, id(ctx.params.id));
    if (cl.owner_id !== me) throw missing();
    await c.query('delete from social_clubs where id=$1', [cl.id]);
    return ok({ deleted: true });
  }));
  add('GET', '/social/chats', run(async (c, me) => {
    const r = await c.query(`select distinct on (other.user_id) m.*,other.handle,other.name,other.avatar_id,other.user_id other_id,
      (select count(*)::int from social_messages u where u.sender_id=other.user_id and u.recipient_id=$1 and u.read_at is null and u.hidden_at is null) unread
      from social_messages m join social_profiles other on other.user_id=case when m.sender_id=$1 then m.recipient_id else m.sender_id end
      where m.hidden_at is null and (m.sender_id=$1 or m.recipient_id=$1) and not exists(select 1 from social_blocks b
        where (b.blocker=$1 and b.blocked=other.user_id) or (b.blocker=other.user_id and b.blocked=$1))
      order by other.user_id,m.created_at desc,m.id desc`, [me]);
    return ok({ chats: r.rows.sort((a,b) => +new Date(b.created_at)- +new Date(a.created_at)).map((x) =>
      ({ person: person(x), last: message(x, me), unread: x.unread })) });
  }));
  add('GET', '/social/chats/:handle', run(async (c, me, ctx) => {
    const p = await profile(c, me, ctx.params.handle ?? ''), [date, uid] = listParams(ctx.url);
    await c.query('update social_messages set read_at=now() where sender_id=$1 and recipient_id=$2 and read_at is null', [p.user_id, me]);
    const r = await c.query(`select * from social_messages where hidden_at is null and ((sender_id=$1 and recipient_id=$2) or (sender_id=$2 and recipient_id=$1))
      and ($3::timestamptz is null or (created_at,id)<($3::timestamptz,$4::uuid))
      order by created_at desc,id desc limit 21`, [me, p.user_id, date, uid]);
    const list = page(r.rows, (x) => message(x, me));
    return ok({ person: person(p), canMessage: p.can_message, messages: list.items, next: list.next });
  }));
  add('POST', '/social/chats/:handle', run(async (c, me, ctx, queue) => {
    const p = await profile(c, me, ctx.params.handle ?? ''), b = obj(await ctx.body());
    const uid = id(b.id);
    if (p.user_id === me) throw denied();
    const prior = await c.query('select * from social_messages where id=$1', [uid]);
    if (prior.rowCount) {
      const m = prior.rows[0]!;
      if (m.sender_id !== me || m.recipient_id !== p.user_id) throw missing();
      return ok({ message: message(m, me) });
    }
    if (!p.can_message) throw denied();
    const text = field(b.text, 1000, 1);
    await quota(c, me, 'messages', 300);
    const r = await c.query('insert into social_messages(id,sender_id,recipient_id,text) values($1,$2,$3,$4) returning *', [uid, me, p.user_id, text]);
    queue(p.user_id,me,'mensagem');
    return [201, { message: message(r.rows[0]!, me) }];
  }));
  add('GET', '/social/notices', run(async (c, me, ctx) => {
    const [date, uid] = listParams(ctx.url);
    const r = await c.query(`select n.*,p.handle,p.name,p.avatar_id from social_notices n
      left join social_profiles p on p.user_id=n.actor_id where n.user_id=$1 and (n.actor_id is null or not exists ${blocked})
      and ($2::timestamptz is null or (n.created_at,n.id)<($2::timestamptz,$3::uuid))
      order by n.created_at desc,n.id desc limit 21`, [me, date, uid]);
    const list = page(r.rows, (x) => ({ id: x.id, kind: x.kind, actor: x.actor_id ? person(x) : null, text: x.text ?? null, postId: x.post_id,
      clubId: x.club_id, at: +new Date(x.created_at), read: x.read_at !== null }));
    return ok({ notices: list.items, next: list.next });
  }));
  add('POST', '/social/notices/read', run(async (c, me) => {
    await c.query('update social_notices set read_at=now() where user_id=$1 and read_at is null', [me]);
    return ok({ ok: true });
  }));
}
