import type { Pool } from 'pg';
import { asUser } from './db.ts';

const csvCell = (v: unknown) => {
  const s = v === null || v === undefined ? '' : typeof v === 'string' ? v : JSON.stringify(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Exporta todos os dados do usuário (LGPD, portabilidade). Inclui uma versão CSV com uma linha por registro. */
export async function exportData(pool: Pool, userId: string) {
  const u = await pool.query<{ email: string; name: string | null; created_at: Date; consent_at: Date | null; consent_version: string | null }>(
    'select email, name, created_at, consent_at, consent_version from users where id = $1',
    [userId],
  );
  const docs = await asUser(pool, userId, (c) =>
    c.query<{ collection: string; id: string; data: unknown; updated_at: string }>(
      `select collection, id, data, updated_at from docs where user_id = $1 and not deleted order by collection, updated_at`,
      [userId],
    ),
  );
  const rows = docs.rows.map((d) => ({ collection: d.collection, id: d.id, updatedAt: new Date(Number(d.updated_at)).toISOString(), data: d.data }));
  const csv = ['colecao,id,atualizado_em,dados', ...rows.map((r) => [r.collection, r.id, r.updatedAt, r.data].map(csvCell).join(','))].join('\n');
  const acc = u.rows[0];
  return {
    exportedAt: new Date().toISOString(),
    account: acc
      ? { email: acc.email, name: acc.name, createdAt: acc.created_at.toISOString(), consentAt: acc.consent_at?.toISOString() ?? null, consentVersion: acc.consent_version }
      : null,
    records: rows,
    csv,
  };
}
