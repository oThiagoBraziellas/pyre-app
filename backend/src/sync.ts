import type { Pool } from 'pg';
import { asUser } from './db.ts';
import { bad, HttpError, isObject } from './http.ts';

const COLLECTION_RE = /^[a-z][a-z0-9_]{0,39}$/;
const MAX_OPS = 500;
const MAX_DOC_BYTES = 256 * 1024;
const PULL_PAGE = 5000;

interface Op {
  op_id: string;
  collection: string;
  id: string;
  data: Record<string, unknown>;
  updated_at: number;
  deleted: boolean;
}

function parseOp(raw: unknown, i: number): Op {
  const where = `ops[${i}]`;
  if (!isObject(raw)) throw bad('op_invalida', `${where}: operação inválida.`);
  const { op_id, collection, id, data, updated_at, deleted } = raw;
  if (typeof op_id !== 'string' || !op_id || op_id.length > 100) throw bad('op_invalida', `${where}: op_id inválido.`);
  if (typeof collection !== 'string' || !COLLECTION_RE.test(collection))
    throw bad('op_invalida', `${where} (${op_id}): collection inválida.`);
  if (typeof id !== 'string' || !id || id.length > 200) throw bad('op_invalida', `${where} (${op_id}): id inválido.`);
  if (!isObject(data)) throw bad('op_invalida', `${where} (${op_id}): data precisa ser um objeto.`);
  if (typeof updated_at !== 'number' || !Number.isSafeInteger(updated_at) || updated_at < 0)
    throw bad('op_invalida', `${where} (${op_id}): updated_at precisa ser epoch em ms.`);
  if (deleted !== undefined && typeof deleted !== 'boolean') throw bad('op_invalida', `${where} (${op_id}): deleted inválido.`);
  if (Buffer.byteLength(JSON.stringify(data)) > MAX_DOC_BYTES)
    throw bad('op_invalida', `${where} (${op_id}): documento maior que 256 KB.`);
  return { op_id, collection, id, data, updated_at, deleted: deleted === true };
}

export async function push(pool: Pool, userId: string, body: unknown, now = Date.now) {
  if (!isObject(body) || !Array.isArray(body.ops)) throw bad('corpo_invalido', 'Envie { ops: [...] }.');
  if (body.ops.length > MAX_OPS) throw bad('lote_grande', `No máximo ${MAX_OPS} operações por envio.`);
  // Um registro ruim não derruba o lote: os outros são gravados e ele volta em `refused`.
  const ops: Op[] = [];
  const refused: { op_id: string | null; message: string }[] = [];
  body.ops.forEach((raw, i) => {
    try { ops.push(parseOp(raw, i)); }
    catch (e) {
      if (!(e instanceof HttpError)) throw e;
      refused.push({ op_id: isObject(raw) && typeof raw.op_id === 'string' ? raw.op_id : null, message: e.message });
    }
  });
  const applied: string[] = [];
  const client = await pool.connect();
  try {
    await client.query('begin');
    await client.query("select set_config('app.user_id', $1, true)", [userId]);
    for (const op of ops) {
      const fresh = await client.query(
        'insert into applied_ops (user_id, op_id) values ($1, $2) on conflict do nothing returning op_id',
        [userId, op.op_id],
      );
      if (fresh.rowCount) {
        // Last-write-wins: só sobrescreve se o updated_at recebido for maior.
        await client.query(
          `insert into docs (user_id, collection, id, data, updated_at, deleted, server_ts)
           values ($1, $2, $3, $4, $5, $6, $7)
           on conflict (user_id, collection, id) do update
             set data = excluded.data, updated_at = excluded.updated_at,
                 deleted = excluded.deleted, server_ts = excluded.server_ts
             where docs.updated_at < excluded.updated_at`,
          [userId, op.collection, op.id, op.data, op.updated_at, op.deleted, now()],
        );
      }
      applied.push(op.op_id);
    }
    await client.query('commit');
  } catch (e) {
    await client.query('rollback').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
  return refused.length ? { applied, refused } : { applied };
}

export async function pull(pool: Pool, userId: string, sinceRaw: string | null, now = Date.now) {
  const since = sinceRaw === null || sinceRaw === '' ? 0 : Number(sinceRaw);
  if (!Number.isSafeInteger(since) || since < 0) throw bad('since_invalido', 'since precisa ser epoch em ms.');
  // Margem de 2 s: escritas concorrentes que gravaram server_ts pouco antes de confirmar
  // aparecem no próximo pull (duplicatas são inofensivas com LWW).
  const cursor = now() - 2000;
  const r = await asUser(pool, userId, (c) =>
    c.query<{ collection: string; id: string; data: unknown; updated_at: string; deleted: boolean; server_ts: string }>(
      `select collection, id, data, updated_at, deleted, server_ts from docs
       where user_id = $1 and server_ts > $2 order by server_ts limit $3`,
      [userId, since, PULL_PAGE + 1],
    ),
  );
  const more = r.rows.length > PULL_PAGE;
  const rows = more ? r.rows.slice(0, PULL_PAGE) : r.rows;
  const docs = rows.map((d) => ({
    collection: d.collection,
    id: d.id,
    data: d.data,
    updated_at: Number(d.updated_at),
    deleted: d.deleted,
  }));
  const last = rows[rows.length - 1];
  const nowOut = more && last ? Number(last.server_ts) - 1 : Math.max(since, cursor);
  return more ? { docs, now: nowOut, more: true } : { docs, now: nowOut };
}
