import { createHash, randomBytes } from 'node:crypto';
import type { Pool } from 'pg';
import webpush from 'web-push';
import type { Config } from '../config.ts';
import { HttpError, bad, isObject, localDay } from '../http.ts';
import { ProviderUnavailable, analyzeMealImage } from './mealVisionProvider.ts';
import { asUser } from '../db.ts';

export const MEAL_VISION_DAILY = 5;
const DEFAULT_PUSH_CAP = 4;
const MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SCOPES = ['widget-now', 'sleep-intake'] as const;
type Scope = (typeof SCOPES)[number];

export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

// ------------------------------------------------------------ meal-vision
export async function mealVision(pool: Pool, cfg: Config, userId: string, body: unknown) {
  if (!isObject(body)) throw bad('corpo_invalido', 'Envie { imageBase64, mime }.');
  const { imageBase64, mime } = body;
  if (typeof mime !== 'string' || !MIMES.has(mime)) throw bad('mime_invalido', 'Formato de imagem não suportado.');
  if (typeof imageBase64 !== 'string' || !imageBase64 || imageBase64.length > 8 * 1024 * 1024 || !/^[A-Za-z0-9+/=\s]+$/.test(imageBase64))
    throw bad('imagem_invalida', 'Imagem inválida ou maior que 6 MB.');
  const day = localDay();
  const r = await pool.query<{ count: number }>(
    `insert into ai_usage (user_id, day, count) values ($1, $2, 1)
     on conflict (user_id, day) do update set count = ai_usage.count + 1
       where ai_usage.count < $3
     returning count`,
    [userId, day, MEAL_VISION_DAILY],
  );
  const used = r.rows[0]?.count;
  if (used === undefined)
    throw new HttpError(429, 'limite_diario', 'Você já usou as 5 leituras de foto de hoje.', { remainingToday: 0 });
  const remainingToday = MEAL_VISION_DAILY - used;
  try {
    const items = await analyzeMealImage(imageBase64.replace(/\s/g, ''), mime, {
      apiKey: cfg.mealVisionApiKey,
      provider: cfg.mealVisionProvider,
    });
    return { items, remainingToday };
  } catch (e) {
    if (e instanceof ProviderUnavailable || e instanceof Error)
      throw new HttpError(503, 'indisponivel', 'A leitura de foto está indisponível agora. Registre pelo texto.', { remainingToday });
    throw e;
  }
}

// ------------------------------------------------------------ push
export function pushKey(cfg: Config) {
  if (!cfg.vapid.publicKey) throw new HttpError(503, 'indisponivel', 'Notificações não configuradas.');
  return { publicKey: cfg.vapid.publicKey };
}

interface Sub { endpoint: string; keys: { p256dh: string; auth: string } }

function parseSub(v: unknown): Sub {
  if (!isObject(v) || typeof v.endpoint !== 'string' || !isObject(v.keys)) throw bad('inscricao_invalida', 'Inscrição de push inválida.');
  const { p256dh, auth } = v.keys;
  let u: URL;
  try { u = new URL(v.endpoint); } catch { throw bad('inscricao_invalida', 'Endpoint de push inválido.'); }
  if (u.protocol !== 'https:' || v.endpoint.length > 1000) throw bad('inscricao_invalida', 'Endpoint de push inválido.');
  if (typeof p256dh !== 'string' || typeof auth !== 'string' || p256dh.length > 200 || auth.length > 100)
    throw bad('inscricao_invalida', 'Chaves da inscrição inválidas.');
  return { endpoint: v.endpoint, keys: { p256dh, auth } };
}

async function pushCap(pool: Pool, userId: string): Promise<number> {
  const r = await asUser(pool, userId, (c) => c.query<{ cap: unknown }>(
    `select data->'push_cap' as cap from docs
     where user_id = $1 and collection = 'settings' and not deleted
     order by updated_at desc limit 1`,
    [userId],
  ));
  const cap = r.rows[0]?.cap;
  return typeof cap === 'number' && Number.isInteger(cap) && cap >= 0 && cap <= 50 ? cap : DEFAULT_PUSH_CAP;
}

export type PushSender = (sub: Sub, payload: string) => Promise<void>;

export function makeWebPushSender(cfg: Config): PushSender {
  return async (sub, payload) => {
    await webpush.sendNotification(sub, payload, {
      vapidDetails: { subject: cfg.vapid.subject, publicKey: cfg.vapid.publicKey, privateKey: cfg.vapid.privateKey },
      TTL: 3600,
      timeout: 8000,
    });
  };
}

export async function sendPush(pool: Pool, cfg: Config, userId: string, body: unknown, sender: PushSender) {
  if (!cfg.vapid.privateKey) throw new HttpError(503, 'indisponivel', 'Notificações não configuradas.');
  if (!isObject(body)) throw bad('corpo_invalido', 'Envie { title, body }.');
  const title = typeof body.title === 'string' ? body.title.trim().slice(0, 100) : '';
  const text = typeof body.body === 'string' ? body.body.trim().slice(0, 300) : '';
  if (!title) throw bad('titulo_obrigatorio', 'Informe o título da notificação.');
  let subs: Sub[];
  if (body.subscription !== undefined && body.subscription !== null) {
    const s = parseSub(body.subscription);
    await pool.query(
      `insert into push_subscriptions (user_id, endpoint, keys) values ($1, $2, $3)
       on conflict (user_id, endpoint) do update set keys = excluded.keys`,
      [userId, s.endpoint, s.keys],
    );
    subs = [s];
  } else {
    const r = await pool.query<Sub>('select endpoint, keys from push_subscriptions where user_id = $1', [userId]);
    subs = r.rows;
  }
  if (!subs.length) throw bad('sem_inscricao', 'Ative as notificações neste aparelho primeiro.');

  const cap = await pushCap(pool, userId);
  const day = localDay();
  const r = await pool.query<{ count: number }>(
    `insert into push_usage (user_id, day, count) select $1, $2, 1 where $3::int > 0
     on conflict (user_id, day) do update set count = push_usage.count + 1 where push_usage.count < $3
     returning count`,
    [userId, day, cap],
  );
  const used = r.rows[0]?.count;
  if (used === undefined) return { sent: false, remainingToday: 0 };

  const payload = JSON.stringify({ title, body: text });
  let sent = false;
  for (const s of subs) {
    try {
      await sender(s, payload);
      sent = true;
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410)
        await pool.query('delete from push_subscriptions where user_id = $1 and endpoint = $2', [userId, s.endpoint]);
    }
  }
  if (!sent) {
    await pool.query('update push_usage set count = count - 1 where user_id = $1 and day = $2 and count > 0', [userId, day]);
    return { sent: false, remainingToday: cap - used + 1 };
  }
  return { sent: true, remainingToday: cap - used };
}

// ------------------------------------------------------------ tokens escopados
export async function issueScopedToken(pool: Pool, cfg: Config, userId: string, body: unknown) {
  const scope = isObject(body) ? body.scope : undefined;
  if (typeof scope !== 'string' || !SCOPES.includes(scope as Scope))
    throw bad('escopo_invalido', 'Escopo deve ser widget-now ou sleep-intake.');
  const token = randomBytes(32).toString('base64url');
  const r = await pool.query<{ id: string }>(
    'insert into api_tokens (user_id, scope, token_hash) values ($1, $2, $3) returning id',
    [userId, scope, sha256(token)],
  );
  return { id: r.rows[0]!.id, token, url: `${cfg.publicUrl}/fn/${scope}?t=${token}` };
}

export async function revokeScopedToken(pool: Pool, userId: string, id: string) {
  if (!UUID_RE.test(id)) throw new HttpError(404, 'nao_encontrado', 'Token não encontrado.');
  const r = await pool.query(
    'update api_tokens set revoked_at = coalesce(revoked_at, now()) where id = $1 and user_id = $2',
    [id, userId],
  );
  if (!r.rowCount) throw new HttpError(404, 'nao_encontrado', 'Token não encontrado.');
  return { ok: true };
}

async function userForToken(pool: Pool, token: string | null, scope: Scope): Promise<string> {
  if (!token || token.length > 200) throw new HttpError(401, 'token_invalido', 'Link inválido ou revogado.');
  const r = await pool.query<{ user_id: string }>(
    'select user_id from api_tokens where token_hash = $1 and scope = $2 and revoked_at is null',
    [sha256(token), scope],
  );
  const row = r.rows[0];
  if (!row) throw new HttpError(401, 'token_invalido', 'Link inválido ou revogado.');
  return row.user_id;
}

function toMs(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string') {
    const t = Date.parse(v);
    return Number.isNaN(t) ? null : t;
  }
  return null;
}

/** Bloco Agora: o bloco em curso (start ≤ agora < end) ou o próximo. Campos lidos de `blocks` e `settings`. */
export async function widgetNow(pool: Pool, token: string | null, now = Date.now()) {
  const userId = await userForToken(pool, token, 'widget-now');
  const [blocks, settings] = await asUser(pool, userId, async (c) => [
    await c.query<{ data: Record<string, unknown> }>(
      `select data from docs where user_id = $1 and collection = 'blocks' and not deleted
       order by updated_at desc limit 1000`,
      [userId],
    ),
    await c.query<{ data: Record<string, unknown> }>(
      `select data from docs where user_id = $1 and collection = 'settings' and not deleted
       order by updated_at desc limit 1`,
      [userId],
    ),
  ] as const);
  let current: Record<string, unknown> | null = null;
  let next: { b: Record<string, unknown>; start: number } | null = null;
  for (const { data } of blocks.rows) {
    const start = toMs(data.start);
    if (start === null) continue;
    const end = toMs(data.end) ?? start + 60 * 60_000;
    if (start <= now && now < end && !current) current = data;
    if (start > now && (!next || start < next.start)) next = { b: data, start };
  }
  const block = current ?? next?.b ?? null;
  const s = settings.rows[0]?.data ?? {};
  const startMs = block ? toMs(block.start) : null;
  const pick = (k: string) => (block && block[k] !== undefined ? block[k] : s[k] !== undefined ? s[k] : null);
  return {
    title: block && typeof block.title === 'string' ? block.title : null,
    start: startMs === null ? null : new Date(startMs).toISOString(),
    readiness: pick('readiness'),
    loadNote: pick('loadNote'),
  };
}

export async function sleepIntake(pool: Pool, token: string | null, body: unknown, now = Date.now) {
  const userId = await userForToken(pool, token, 'sleep-intake');
  if (!isObject(body)) throw bad('corpo_invalido', 'Envie { date, minutes }.');
  const { date, minutes } = body;
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`)))
    throw bad('data_invalida', 'Data deve ser YYYY-MM-DD.');
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 0 || minutes > 1440)
    throw bad('minutos_invalidos', 'Minutos devem estar entre 0 e 1440.');
  const t = now();
  await asUser(pool, userId, (c) => c.query(
    `insert into docs (user_id, collection, id, data, updated_at, deleted, server_ts)
     values ($1, 'sleep', $2, $3, $4, false, $4)
     on conflict (user_id, collection, id) do update
       set data = excluded.data, updated_at = excluded.updated_at, deleted = false, server_ts = excluded.server_ts
       where docs.updated_at < excluded.updated_at`,
    [userId, `intake-${date}`, { date, minutes: Math.round(minutes), source: 'atalhos' }, t],
  ));
  return { ok: true };
}
