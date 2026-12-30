// Persistência local offline-first: um armazenamento de documentos sobre SQLite + fila de sincronização.
// Funciona no iOS, Android e Web (expo-sqlite com wasm).
import * as SQLite from 'expo-sqlite';

export interface StoredDoc { collection: string; id: string; data: unknown; updated_at: number; deleted: boolean }
export interface QueuedOp extends StoredDoc { op_id: string }

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDb() {
  if (!dbPromise) {
    dbPromise = (async () => {
      const open = async (file:string) => {
      const db = await SQLite.openDatabaseAsync(file);
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS docs (
          collection TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL,
          updated_at INTEGER NOT NULL, deleted INTEGER NOT NULL DEFAULT 0,
          PRIMARY KEY (collection, id));
        CREATE TABLE IF NOT EXISTS sync_queue (
          op_id TEXT PRIMARY KEY NOT NULL, collection TEXT NOT NULL, id TEXT NOT NULL,
          data TEXT NOT NULL, updated_at INTEGER NOT NULL, deleted INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS run_points (seq INTEGER PRIMARY KEY AUTOINCREMENT, data TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
      `);
      return db;
      };
      // Instalações anteriores ao login podem ter registros sem dono.
      // Mantenha o banco original intacto, sem enviar esse histórico para a primeira conta.
      const original = await open('pyre.db');
      const own = await original.getFirstAsync<{value:string}>("SELECT value FROM meta WHERE key IN ('owner','auth') AND value NOT IN ('','null')");
      if (!own) {
        const legacy = await original.getFirstAsync("SELECT 1 FROM docs UNION ALL SELECT 1 FROM sync_queue UNION ALL SELECT 1 FROM run_points UNION ALL SELECT 1 FROM meta WHERE key IN ('last_pull','onboarded','setup.v5') LIMIT 1");
        if (legacy) {
          await original.closeAsync();
          return open('pyre-accounts.db');
        }
      }
      return original;
    })();
  }
  return dbPromise;
}

// Todas as escritas passam por uma fila única: o SQLite não aceita transações aninhadas/concorrentes.
let chain: Promise<unknown> = Promise.resolve();
function serial<T>(fn: () => Promise<T>): Promise<T> {
  const run = chain.then(fn, fn);
  chain = run.catch(() => undefined);
  return run;
}

const inTx = (db: SQLite.SQLiteDatabase, fn: () => Promise<void>) => db.withTransactionAsync(fn);

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
export const newId = uid;

export async function loadAll(): Promise<StoredDoc[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ collection: string; id: string; data: string; updated_at: number; deleted: number }>(
    'SELECT collection, id, data, updated_at, deleted FROM docs WHERE deleted = 0');
  return rows.map((r) => ({ collection: r.collection, id: r.id, data: JSON.parse(r.data), updated_at: r.updated_at, deleted: false }));
}

// Grava localmente e enfileira para a nuvem, numa única transação.
export const writeDoc = (collection: string, id: string, data: unknown, deleted = false) => writeDocs([{ collection, id, data, deleted }]);
/** Tudo ou nada: uma falha no meio não deixa metade da mudança gravada. */
export function writeDocs(docs: { collection: string; id: string; data: unknown; deleted?: boolean }[]) {
  return serial(async () => {
    const db = await getDb();
    const now = Date.now();
    await inTx(db, async () => { for (const d of docs) await writeDocNow(db, now, d.collection, d.id, JSON.stringify(d.data ?? null), !!d.deleted); });
  });
}
async function writeDocNow(db: SQLite.SQLiteDatabase, now: number, collection: string, id: string, json: string, deleted: boolean) {
  await db.runAsync(
    `INSERT INTO docs (collection, id, data, updated_at, deleted) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(collection, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at, deleted = excluded.deleted`,
    collection, id, json, now, deleted ? 1 : 0);
  await db.runAsync(
    'INSERT INTO sync_queue (op_id, collection, id, data, updated_at, deleted) VALUES (?, ?, ?, ?, ?, ?)',
    uid(), collection, id, json, now, deleted ? 1 : 0);
}

// Aplica documentos vindos da nuvem (last-write-wins), sem reenfileirar.
export function applyRemote(docs: StoredDoc[]) {
  return serial(async () => {
    const applied: StoredDoc[] = [];
    const db = await getDb();
    await inTx(db, async () => {
      for (const d of docs) {
        const result = await db.runAsync(
          `INSERT INTO docs (collection, id, data, updated_at, deleted) VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(collection, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at, deleted = excluded.deleted
           WHERE excluded.updated_at > docs.updated_at`,
          d.collection, d.id, JSON.stringify(d.data ?? null), d.updated_at, d.deleted ? 1 : 0);
        if (result.changes) applied.push(d);
      }
    });
    return applied;
  });
}

// O banco da conta recusa caractere nulo e emoji cortado ao meio.
const clean = (_: string, v: unknown) => typeof v === 'string' ? v.replace(/[\0\ud800-\udfff]/gu, '') : v;

export async function pendingOps(limit = 200): Promise<QueuedOp[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ op_id: string; collection: string; id: string; data: string; updated_at: number; deleted: number }>(
    'SELECT * FROM sync_queue ORDER BY updated_at LIMIT ?', limit);
  return rows.map((r) => ({ ...r, data: JSON.parse(r.data, clean), deleted: !!r.deleted }));
}
export async function countPending() {
  await chain;
  const db = await getDb();
  const r = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM sync_queue');
  return r?.n ?? 0;
}
export function ackOps(opIds: string[]) {
  if (!opIds.length) return Promise.resolve();
  return serial(async () => {
    const db = await getDb();
    await inTx(db, async () => {
      for (const id of opIds) await db.runAsync('DELETE FROM sync_queue WHERE op_id = ?', id);
    });
  });
}

export async function getMeta(key: string) {
  const db = await getDb();
  const r = await db.getFirstAsync<{ value: string }>('SELECT value FROM meta WHERE key = ?', key);
  return r?.value ?? null;
}
export function setMeta(key: string, value: string | null) {
  return serial(() => setMetaNow(key, value));
}
async function setMetaNow(key: string, value: string | null) {
  const db = await getDb();
  if (value === null) await db.runAsync('DELETE FROM meta WHERE key = ?', key);
  else await db.runAsync('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, value);
}

// Corrida em andamento: cada ponto é gravado na hora, só neste aparelho, para sobreviver ao app fechado.
export const addRunPoints = (points: unknown[]) => serial(async () => {
  const db = await getDb();
  for (const p of points) await db.runAsync('INSERT INTO run_points (data) VALUES (?)', JSON.stringify(p));
});
export async function readRunPoints<T>(): Promise<T[]> {
  const db = await getDb();
  return (await db.getAllAsync<{ data: string }>('SELECT data FROM run_points ORDER BY seq')).map((r) => JSON.parse(r.data));
}
export const clearRunPoints = () => serial(async () => { await (await getDb()).execAsync('DELETE FROM run_points;'); });

export async function exportAll() {
  const db = await getDb();
  return db.getAllAsync('SELECT collection, id, data, updated_at, deleted FROM docs');
}
export function wipe() {
  return serial(async () => {
    const db = await getDb();
    await db.execAsync('DELETE FROM docs; DELETE FROM sync_queue; DELETE FROM meta; DELETE FROM run_points;');
  });
}
