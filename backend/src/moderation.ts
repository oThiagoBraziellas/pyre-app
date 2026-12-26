import type { Pool } from 'pg';
import { bad, HttpError, isObject } from './http.ts';
import { soon } from './push.ts';

type Context = { url: URL; user: () => Promise<string>; body: () => Promise<unknown> };
type Add = (method: string, path: string, handler: (c: Context) => Promise<[number, unknown]>) => void;
type Notify = (user: string, text: string, url: string) => Promise<void>;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const missing = () => new HttpError(404,'nao_encontrado','Não encontrado.');
const denied = () => new HttpError(403,'sem_permissao','Sem permissão.');
const invalid = () => bad('dados_invalidos','Confira os dados enviados.');

const YOURS: Record<string,string> = {post:'Sua publicação',comentario:'Seu comentário',clube:'Seu clube',mensagem:'Sua mensagem'};
const punished = (target: string, action: unknown, days: unknown, note: string) =>
  `${action==='suspender' ? `Sua conta na comunidade foi suspensa por ${days} ${days===1 ? 'dia' : 'dias'}.` : `${YOURS[target]} saiu do ar.`} Motivo: ${note.trim()}`;
const answer = (action: unknown, note: string) => `${action==='manter' ? 'Tiramos a sua suspensão.' : 'Mantivemos a sua suspensão.'} ${note.trim()}`.trim();

export function registerModeration(add: Add, pool: Pool, notify: Notify) {
  const moderator = async (me: string) => {
    const r = await pool.query('select moderator from users where id=$1',[me]);
    if (!r.rows[0]?.moderator) throw missing();
  };
  add('GET','/social/reports',async (ctx) => {
    const me=await ctx.user();
    const p=await pool.query('select 1 from social_profiles where user_id=$1',[me]);
    if (!p.rowCount) throw new HttpError(403,'sem_perfil','Crie seu perfil social primeiro.');
    const r=await pool.query(`select target,reason,created_at,status,note from social_reports
      where reporter_id=$1 and target<>'contestacao' order by created_at desc`,[me]);
    return [200,{reports:r.rows.map((x)=>({target:x.target,reason:x.reason,at:+new Date(x.created_at),status:x.status,note:x.note}))}];
  });
  add('GET','/social/moderation',async (ctx) => {
    const me=await ctx.user(); await moderator(me);
    const status=ctx.url.searchParams.get('status') ?? 'aberta';
    if (!['aberta','decidida'].includes(status)) throw invalid();
    let after: string[]|null=null;
    const raw=ctx.url.searchParams.get('before');
    if (raw) {
      try {
        const v=JSON.parse(Buffer.from(raw,'base64url').toString());
        if (!Array.isArray(v) || v.length!==3 || !Number.isFinite(Date.parse(v[0])) || typeof v[1]!=='string' || !uuid.test(v[2])) throw Error();
        after=v;
      } catch { throw bad('cursor_invalido','Página inválida.'); }
    }
    const params: (string|null)[] = after ?? [null,null,null];
    const r=await pool.query<Record<string,any>>(`select target,target_id,count(*)::int reports,array_agg(distinct reason) reasons,
      min(created_at) first_at,(array_agg(snapshot order by created_at))[1] snapshot,
      bool_or(status='removida') removed
      from social_reports where ${status==='aberta' ? "status='aberta'" : "status<>'aberta'"}
      group by target,target_id
      having ($1::timestamptz is null or (min(created_at),target,target_id)>($1::timestamptz,$2::text,$3::uuid))
      order by first_at,target,target_id limit 21`,params);
    const items=[];
    for (const x of r.rows.slice(0,20)) {
      const snapshot=x.snapshot ?? {};
      const author=typeof snapshot.author==='string' ? snapshot.author : null;
      const p=author ? await pool.query('select handle,name,avatar_id from social_profiles where user_id=$1',[author]) : null;
      const table=({post:'social_posts',comentario:'social_comments',clube:'social_clubs',mensagem:'social_messages'} as Record<string,string>)[x.target];
      const current=table ? (await pool.query(`select hidden_at from ${table} where id=$1`,[x.target_id])).rows[0] : null;
      const hidden=table ? !current || current.hidden_at != null : !!x.removed;
      items.push({target:x.target,targetId:x.target_id,reports:x.reports,reasons:x.reasons,
        firstAt:+new Date(x.first_at),hidden,status:status==='aberta'?'aberta':'decidida',
        person:p?.rows[0] ? {handle:p.rows[0].handle,name:p.rows[0].name,avatar:p.rows[0].avatar_id ? `/media/${p.rows[0].avatar_id}` : null} : null,
        text:snapshot.text ?? null,photo:snapshot.photo ? `/media/${snapshot.photo}` : null,clubName:snapshot.clubName ?? null});
    }
    const tail=r.rows[19];
    return [200,{items,next:r.rows.length>20 ? Buffer.from(JSON.stringify([new Date(tail!.first_at).toISOString(),tail!.target,tail!.target_id])).toString('base64url') : null}];
  });
  add('POST','/social/moderation',async (ctx) => {
    const me=await ctx.user(); await moderator(me);
    const b=await ctx.body();
    if (!isObject(b) || typeof b.target!=='string' || !['post','comentario','pessoa','clube','mensagem','contestacao'].includes(b.target) ||
      typeof b.targetId!=='string' || !uuid.test(b.targetId) || !['manter','remover','suspender'].includes(b.action as string) ||
      typeof b.note!=='string' || (b.action!=='manter' && b.note.trim().length<1) || b.note.length>500 ||
      (b.action==='suspender' && ![1,7,30].includes(b.days as number)) ||
      (b.action!=='suspender' && b.days!==undefined) || (b.target==='pessoa' && b.action==='remover') ||
      (b.target==='contestacao' && b.action==='suspender')) throw invalid();
    const client=await pool.connect();
    let recipients: string[]=[];
    let author: string|null=null;
    let result='';
    try {
      await client.query('begin');
      await client.query('select pg_advisory_xact_lock(hashtext($1),hashtext($2))',[b.target,b.targetId]);
      if (b.target==='contestacao') {
        const a=await client.query('select * from social_appeals where id=$1 and status=$2 for update',[b.targetId,'aberta']);
        if (!a.rowCount) throw missing();
        author=a.rows[0]!.user_id;
        if (author===me) throw denied();
        result=b.action==='manter'?'mantida':'removida';
        await client.query('update social_appeals set status=$2,decided_at=now(),decided_by=$3,note=$4 where id=$1',[b.targetId,result,me,b.note.trim()]);
        if (b.action==='manter') await client.query('update social_profiles set suspended_until=null where user_id=$1 and suspended_until=(select suspended_until from social_appeals where id=$2)',[author,b.targetId]);
        await client.query(`insert into social_notices(user_id,actor_id,kind,text) values($1,null,'moderacao',$2)`,[author,answer(b.action,b.note)]);
        await client.query(`update social_reports set status=$2,decided_at=now(),decided_by=$3,note=$4
          where target='contestacao' and target_id=$1 and status='aberta'`,[b.targetId,result,me,b.note.trim()]);
      } else {
        const reports=await client.query(`select reporter_id,snapshot from social_reports
          where target=$1 and target_id=$2 and status='aberta' for update`,[b.target,b.targetId]);
        if (!reports.rowCount) throw missing();
        recipients=reports.rows.map((x)=>x.reporter_id);
        author=reports.rows[0]!.snapshot?.author ?? (b.target==='pessoa' ? b.targetId : null);
        // Denúncia gravada pela API anterior não tem cópia: o autor vem do conteúdo.
        const owner=({post:['social_posts','author_id'],comentario:['social_comments','author_id'],clube:['social_clubs','owner_id'],mensagem:['social_messages','sender_id']} as Record<string,[string,string]>)[b.target];
        if (!author && owner) author=(await client.query(`select ${owner[1]} id from ${owner[0]} where id=$1`,[b.targetId])).rows[0]?.id ?? null;
        if (!author && b.action!=='manter') throw missing();
        if (author===me) throw denied();
        result=b.action==='manter'?'mantida':'removida';
        const table=({post:'social_posts',comentario:'social_comments',clube:'social_clubs',mensagem:'social_messages'} as Record<string,string>)[b.target];
        // Suspender também tira do ar: a denúncia fecha aqui, sem segunda chance de remover.
        if (table) await client.query(`update ${table} set hidden_at=${b.action==='manter'?'null':'now()'} where id=$1`,[b.targetId]);
        if (b.action==='suspender') await client.query(`update social_profiles set suspended_until=greatest(coalesce(suspended_until,now()),now()+($2::int * interval '1 day')) where user_id=$1`,[author,b.days]);
        await client.query(`update social_reports set status=$3,decided_at=now(),decided_by=$4,note=$5
          where target=$1 and target_id=$2 and status='aberta'`,[b.target,b.targetId,result,me,b.note.trim()]);
        for (const recipient of recipients) await client.query(`insert into social_notices(user_id,actor_id,kind,text)
          values($1,null,'moderacao','Analisamos sua denúncia')`,[recipient]);
        if (b.action==='remover' || b.action==='suspender') await client.query(`insert into social_notices(user_id,actor_id,kind,text)
          values($1,null,'moderacao',$2)`,[author,punished(b.target,b.action,b.days,b.note)]);
      }
      await client.query(`insert into social_moderation_log(moderator_id,target,target_id,action,note) values($1,$2,$3,$4,$5)`,[me,b.target,b.targetId,b.action,b.note.trim()]);
      await client.query('commit');
    } catch(e) { await client.query('rollback'); throw e; } finally { client.release(); }
    const sends=recipients.map((x)=>notify(x,'Analisamos sua denúncia','/denuncias'));
    if (author && b.target==='contestacao') sends.push(notify(author,'Respondemos sua contestação','/avisos'));
    else if (author && b.action!=='manter') sends.push(notify(author,punished(b.target as string,b.action,b.days,b.note as string),b.action==='suspender' ? '/denuncias' : '/avisos'));
    await soon(sends);
    return [200,{status:result}];
  });
  add('POST','/social/appeal',async (ctx) => {
    const me=await ctx.user(), b=await ctx.body();
    if (!isObject(b) || typeof b.text!=='string' || b.text.trim().length<10 || b.text.length>500) throw invalid();
    const client=await pool.connect();
    try {
      await client.query('begin');
      const r=await client.query(`insert into social_appeals(user_id,suspended_until,text)
        select user_id,suspended_until,$2 from social_profiles where user_id=$1 and suspended_until>now()
        on conflict(user_id,suspended_until) do nothing returning id`,[me,b.text.trim()]);
      if (!r.rowCount) throw new HttpError(403,'sem_permissao','Contestação indisponível para esta suspensão.');
      await client.query(`insert into social_reports(reporter_id,target,target_id,reason,snapshot)
        values($1,'contestacao',$2,'contestação',$3)`,[me,r.rows[0]!.id,{author:me,text:b.text.trim()}]);
      const mods=await client.query('select id from users where moderator and id<>$1',[me]);
      for (const mod of mods.rows) await client.query("insert into social_notices(user_id,actor_id,kind,text) values($1,null,'moderacao','Nova contestação')",[mod.id]);
      await client.query('commit');
      await soon(mods.rows.map((x)=>notify(x.id,'Nova contestação','/moderacao')));
      return [200,{received:true}];
    } catch(e) { await client.query('rollback'); throw e; } finally { client.release(); }
  });
}
