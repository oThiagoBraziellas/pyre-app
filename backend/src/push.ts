import type { Pool } from 'pg';
import type { Config } from './config.ts';
import { bad, HttpError, isObject } from './http.ts';
import type { PushSender } from './fn/functions.ts';

type Context = { user: () => Promise<string>; body: () => Promise<unknown> };
type Add = (method: string, path: string, handler: (c: Context) => Promise<[number, unknown]>) => void;
type Kind = 'mensagem'|'comentario'|'curtida'|'seguidor'|'clube'|'moderacao'|'lembrete';
const kinds = new Set<Kind>(['mensagem','comentario','curtida','seguidor','clube','moderacao','lembrete']);
const okay = (v: unknown): [number, unknown] => [200,v];
const invalid = () => bad('dados_invalidos', 'Confira os dados enviados.');
const internalUrl = (v: unknown): v is string => typeof v === 'string' && /^\/[^/\\\s?#][^\\\s?#]*$/.test(v) && v.length <= 300;

export function endpointAllowed(raw: unknown): raw is string {
  if (typeof raw !== 'string' || raw.length > 1000) return false;
  try {
    const u = new URL(raw);
    const h = u.hostname.toLowerCase();
    return u.protocol === 'https:' && !u.username && !u.password && !u.port && !u.hash &&
      (h === 'fcm.googleapis.com' || h.endsWith('.push.apple.com') ||
        h.endsWith('.push.services.mozilla.com') || h.endsWith('.notify.windows.com'));
  } catch { return false; }
}

/** Espera o envio só por um instante: serviço de avisos lento não pode segurar a resposta. */
export const soon = (sends: Promise<unknown>[]) => sends.length ? Promise.race([Promise.allSettled(sends), new Promise((r) => { setTimeout(r, 400).unref(); })]) : undefined;

function timezone(raw: unknown): raw is string {
  if (typeof raw !== 'string' || raw.length > 100) return false;
  try { new Intl.DateTimeFormat('en-US', { timeZone: raw }); return true; } catch { return false; }
}

async function devices(pool: Pool, userId: string) {
  const r = await pool.query<{ count: number }>('select count(*)::int count from push_subscriptions where user_id=$1', [userId]);
  return r.rows[0]!.count;
}

export async function sendToUser(pool: Pool, sender: PushSender, userId: string, kind: Kind,
  payload: { title: string; body: string; url: string; tag: string }, actor?: string): Promise<number> {
  try {
    if (actor && (await pool.query(`select 1 from social_blocks where (blocker=$1 and blocked=$2) or (blocker=$2 and blocked=$1)`, [userId, actor])).rowCount) return 0;
    const r = await pool.query(`select endpoint,keys from push_subscriptions where user_id=$1
      and not exists(select 1 from push_prefs where user_id=$1 and $2=any(off))`, [userId, kind]);
    let sent = 0;
    for (const s of r.rows) {
      try { await sender(s, JSON.stringify(payload)); sent++; }
      catch (e) {
        if ([404,410].includes((e as { statusCode?: number }).statusCode ?? 0))
          await pool.query('delete from push_subscriptions where user_id=$1 and endpoint=$2', [userId,s.endpoint]);
      }
    }
    return sent;
  } catch { return 0; }
}

export async function eventPush(pool: Pool, sender: PushSender, userId: string, kind: Kind,
  payload: { title: string; body: string; url: string; tag: string }, actor?: string, postId?: string) {
  if (kind === 'curtida' && postId) {
    const r = await pool.query(`insert into push_like_hours(user_id,post_id,sent_at) values($1,$2,now())
      on conflict(user_id,post_id) do update set sent_at=excluded.sent_at
      where push_like_hours.sent_at < now()-interval '1 hour' returning 1`, [userId,postId]);
    if (!r.rowCount) return;
  }
  await sendToUser(pool,sender,userId,kind,payload,actor);
}

export function registerPush(add: Add, pool: Pool, cfg: Config, sender: PushSender) {
  add('GET','/push',async (c) => {
    const me = await c.user();
    const r = await pool.query('select off from push_prefs where user_id=$1',[me]);
    return okay({ publicKey: cfg.vapid.publicKey, devices: await devices(pool,me), off: r.rows[0]?.off ?? [] });
  });
  add('POST','/push/subscribe',async (c) => {
    const me = await c.user(), b = await c.body();
    if (!isObject(b) || !endpointAllowed(b.endpoint) || !isObject(b.keys) ||
      typeof b.keys.p256dh !== 'string' || !b.keys.p256dh || b.keys.p256dh.length > 200 ||
      typeof b.keys.auth !== 'string' || !b.keys.auth || b.keys.auth.length > 100 || !timezone(b.tz)) throw invalid();
    const client = await pool.connect();
    try {
      await client.query('begin');
      await client.query('select id from users where id=$1 for update',[me]);
      await client.query('select pg_advisory_xact_lock(hashtext($1))',[b.endpoint]);
      await client.query('delete from push_subscriptions where endpoint=$1 and user_id<>$2',[b.endpoint,me]);
      await client.query(`insert into push_subscriptions(user_id,endpoint,keys,p256dh,auth,tz,seen_at)
        values($1,$2,$3,$4,$5,$6,now()) on conflict(user_id,endpoint) do update
        set keys=$3,p256dh=$4,auth=$5,tz=$6,seen_at=now()`, [me,b.endpoint,b.keys,b.keys.p256dh,b.keys.auth,b.tz]);
      await client.query(`delete from push_subscriptions where id in
        (select id from push_subscriptions where user_id=$1 order by seen_at desc,id desc offset 10)`,[me]);
      await client.query('commit');
    } catch (e) { await client.query('rollback'); throw e; } finally { client.release(); }
    return okay({ devices: await devices(pool,me) });
  });
  add('POST','/push/unsubscribe',async (c) => {
    const me=await c.user(), b=await c.body();
    if (!isObject(b) || typeof b.endpoint!=='string' || b.endpoint.length>1000) throw invalid();
    await pool.query('delete from push_subscriptions where user_id=$1 and endpoint=$2',[me,b.endpoint]);
    return okay({ devices: await devices(pool,me) });
  });
  add('PUT','/push/prefs',async (c) => {
    const me=await c.user(), b=await c.body();
    if (!isObject(b) || !Array.isArray(b.off) || !b.off.every((k) => kinds.has(k)) || new Set(b.off).size !== b.off.length) throw invalid();
    await pool.query(`insert into push_prefs(user_id,off) values($1,$2) on conflict(user_id) do update set off=$2`,[me,b.off]);
    return okay({ off: b.off });
  });
  add('PUT','/push/reminders',async (c) => {
    const me=await c.user(), b=await c.body();
    if (!isObject(b) || !Array.isArray(b.items) || b.items.length > 20 || !b.items.every((v) =>
      isObject(v) && typeof v.key==='string' && v.key.length>0 && v.key.length<=80 &&
      typeof v.minute==='number' && Number.isInteger(v.minute) && v.minute>=0 && v.minute<=1439 &&
      Array.isArray(v.days) && v.days.length>0 && v.days.every((d) => Number.isInteger(d) && d>=0 && d<=6) &&
      typeof v.title==='string' && v.title.length>0 && v.title.length<=60 &&
      typeof v.body==='string' && v.body.length<=140 && internalUrl(v.url)) ||
      new Set(b.items.map((v: {key:string}) => v.key)).size !== b.items.length) throw invalid();
    const client=await pool.connect();
    try {
      await client.query('begin');
      await client.query('select id from users where id=$1 for update',[me]);
      await client.query('delete from push_reminders where user_id=$1 and not (key=any($2::text[]))',[me,b.items.map((v:{key:string})=>v.key)]);
      for (const v of b.items) await client.query(`insert into push_reminders(user_id,key,minute,days,title,body,url)
        values($1,$2,$3,$4,$5,$6,$7) on conflict(user_id,key) do update
        set minute=$3,days=$4,title=$5,body=$6,url=$7`,[me,v.key,v.minute,v.days,v.title,v.body,v.url]);
      await client.query('commit');
    } catch(e) { await client.query('rollback'); throw e; } finally { client.release(); }
    return okay({ count:b.items.length });
  });
  add('POST','/push/test',async (c) => {
    const me=await c.user();
    const r=await pool.query(`insert into push_test_usage(user_id,day,count) values($1,current_date,1)
      on conflict(user_id,day) do update set count=push_test_usage.count+1 where push_test_usage.count<5 returning count`,[me]);
    if (!r.rowCount) throw new HttpError(429,'limite_diario','Limite diário atingido.');
    return okay({ sent: await sendToUser(pool,sender,me,'lembrete',{title:'PYRE',body:'Notificações ativas',url:'/',tag:'teste'}) });
  });
}

function localParts(now: Date, tz: string) {
  const parts = new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',weekday:'short',hourCycle:'h23'}).formatToParts(now);
  const get=(kind:string)=>parts.find((p)=>p.type===kind)!.value;
  const date=`${get('year')}-${get('month')}-${get('day')}`;
  const day=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(get('weekday'));
  return {date,day,minute:Number(get('hour'))*60+Number(get('minute'))};
}

export async function sweepReminders(pool: Pool, now: Date, sender: PushSender): Promise<number> {
  const r=await pool.query(`select r.*,r.last_sent::text sent_day,s.tz from push_reminders r join lateral
    (select tz from push_subscriptions where user_id=r.user_id order by seen_at desc,id desc limit 1) s on true
    where not exists(select 1 from push_prefs where user_id=r.user_id and 'lembrete'=any(off))`);
  let sent=0;
  for (const reminder of r.rows) {
    try {
      const local=localParts(now,reminder.tz);
      let delay=local.minute-reminder.minute, day=local.day, date=local.date;
      if (delay<0 && local.minute<10) {
        delay+=1440;
        day=(day+6)%7;
        const previous=new Date(`${date}T00:00:00Z`);
        previous.setUTCDate(previous.getUTCDate()-1);
        date=previous.toISOString().slice(0,10);
      }
      if (!reminder.days.includes(day) || delay<0 || delay>10 || reminder.sent_day===date) continue;
      const claimed=await pool.query(`update push_reminders set last_sent=$3 where user_id=$1 and key=$2
        and (last_sent is null or last_sent<>$3::date) returning 1`,[reminder.user_id,reminder.key,date]);
      if (!claimed.rowCount) continue;
      const capRow=await pool.query(`select coalesce(data->'push_cap',data->'pushCap') cap from docs where user_id=$1 and collection='settings' and not deleted order by updated_at desc limit 1`,[reminder.user_id]);
      const raw=capRow.rows[0]?.cap;
      const cap=typeof raw==='number' && Number.isInteger(raw) && raw>=0 && raw<=50 ? raw : 4;
      const usage=await pool.query(`insert into push_usage(user_id,day,count) select $1,$2,1 where $3::int>0
        on conflict(user_id,day) do update set count=push_usage.count+1 where push_usage.count<$3 returning 1`,[reminder.user_id,local.date,cap]);
      if (!usage.rowCount) continue;
      const reached=await sendToUser(pool,sender,reminder.user_id,'lembrete',{title:reminder.title,body:reminder.body,url:reminder.url,tag:`lembrete:${reminder.key}`});
      sent+=reached;
      if (!reached) { // ninguém recebeu: tenta de novo no próximo minuto, dentro da janela de dez
        await pool.query('update push_reminders set last_sent=null where user_id=$1 and key=$2',[reminder.user_id,reminder.key]);
        await pool.query('update push_usage set count=count-1 where user_id=$1 and day=$2 and count>0',[reminder.user_id,local.date]);
      }
    } catch { /* uma inscrição inválida não interrompe as outras */ }
  }
  return sent;
}
