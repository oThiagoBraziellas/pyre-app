import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { dbConfig } from './config.ts';

/**
 * Aplica as migrações pendentes (idempotente, com advisory lock) e garante o papel restrito da API.
 * Conecta como administrador. Diretório: MIGRATIONS_DIR ou ../db/migrations relativo a este arquivo.
 */
export async function migrate(opts: { dir?: string; appUser?: string; appPassword?: string; log?: (m: string) => void } = {}) {
  const log = opts.log ?? console.log;
  const here = dirname(fileURLToPath(import.meta.url));
  const dir = opts.dir ?? process.env.MIGRATIONS_DIR ??
    (existsSync(join(here, 'migrations')) ? join(here, 'migrations') : join(here, '..', 'db', 'migrations'));
  const client = new pg.Client(dbConfig('admin'));
  await client.connect();
  try {
    await client.query('select pg_advisory_lock(727001)');
    await client.query(`create table if not exists schema_migrations (
      version text primary key, applied_at timestamptz not null default now())`);
    const done = new Set((await client.query<{ version: string }>('select version from schema_migrations')).rows.map((r) => r.version));
    const files = readdirSync(dir).filter((f) => /^\d+_.+\.sql$/.test(f)).sort();
    for (const f of files) {
      if (done.has(f)) continue;
      const sql = readFileSync(join(dir, f), 'utf8');
      await client.query('begin');
      try {
        await client.query(sql);
        await client.query('insert into schema_migrations (version) values ($1)', [f]);
        await client.query('commit');
        log(`migração aplicada: ${f}`);
      } catch (e) {
        await client.query('rollback');
        throw new Error(`falha na migração ${f}: ${(e as Error).message}`);
      }
    }
    const appUser = opts.appUser ?? process.env.DB_APP_USER;
    const appPassword = opts.appPassword ?? process.env.DB_APP_PASSWORD;
    if (appUser && appPassword) {
      if (!/^[a-z_][a-z0-9_]{0,40}$/.test(appUser)) throw new Error('DB_APP_USER inválido');
      const exists = await client.query('select 1 from pg_roles where rolname = $1', [appUser]);
      const pw = client.escapeLiteral(appPassword);
      await client.query(`${exists.rowCount ? 'alter' : 'create'} role ${appUser} login password ${pw}`);
      const db = (await client.query<{ d: string }>('select current_database() as d')).rows[0]!.d;
      await client.query(`grant connect on database ${client.escapeIdentifier(db)} to ${appUser}`);
      await client.query(`grant usage on schema public to ${appUser}`);
      await client.query(`grant select, insert, update, delete on all tables in schema public to ${appUser}`);
      await client.query(`grant usage, select on all sequences in schema public to ${appUser}`);
      await client.query(`revoke all on schema_migrations from ${appUser}`);
      log(`papel ${appUser} atualizado (somente DML)`);
    }
    log(`migrações em dia (${files.length} arquivos)`);
  } finally {
    await client.query('select pg_advisory_unlock(727001)').catch(() => {});
    await client.end();
  }
}

