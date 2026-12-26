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
  const exported = await asUser(pool, userId, async (c) => {
    const tables = ['social_profiles','social_follows','social_blocks','social_clubs','social_club_members',
      'social_posts','social_likes','social_comments','social_messages','social_notices','social_reports','social_media'];
    const out: Record<string, unknown[]> = {};
    for (const table of tables) {
      const col = table === 'social_follows' ? 'follower' : table === 'social_blocks' ? 'blocker'
        : table === 'social_likes' || table === 'social_club_members' || table === 'social_notices' ? 'user_id'
        : table === 'social_clubs' ? 'owner_id' : table === 'social_posts' || table === 'social_comments' ? 'author_id'
        : table === 'social_messages' ? 'sender_id' : table === 'social_reports' ? 'reporter_id' : 'user_id';
      const where = table === 'social_messages' ? '(sender_id=$1 or recipient_id=$1)'
        : table === 'social_follows' ? '(follower=$1 or followed=$1)' : `${col}=$1`;
      const result = await c.query(`select * from ${table} where ${where}`, [userId]);
      out[table] = table === 'social_media' ? result.rows.map((r) => ({ id: r.id, ratio: r.ratio, base64: r.bytes.toString('base64') })) : result.rows;
    }
    const push: Record<string, unknown[]> = {};
    for (const table of ['push_prefs','push_reminders','push_test_usage','push_like_hours'])
      push[table] = (await c.query(`select * from ${table} where user_id=$1`,[userId])).rows;
    push.push_subscriptions = (await c.query(`select id,tz,created_at,seen_at from push_subscriptions where user_id=$1`,[userId])).rows;

    out.social_appeals = (await c.query('select id,text,status,note,created_at,decided_at,suspended_until from social_appeals where user_id=$1',[userId])).rows;
    out.social_moderation_log = (await c.query(`select id,target,target_id,action,note,created_at from social_moderation_log
      where (target='pessoa' and target_id=$1)
      or (target='post' and target_id in (select id from social_posts where author_id=$1))
      or (target='comentario' and target_id in (select id from social_comments where author_id=$1))
      or (target='clube' and target_id in (select id from social_clubs where owner_id=$1))
      or (target='mensagem' and target_id in (select id from social_messages where sender_id=$1))
      or (target='contestacao' and target_id in (select id from social_appeals where user_id=$1))`,[userId])).rows;
    return { social: out, push };
  });
  return {
    exportedAt: new Date().toISOString(),
    account: acc
      ? { email: acc.email, name: acc.name, createdAt: acc.created_at.toISOString(), consentAt: acc.consent_at?.toISOString() ?? null, consentVersion: acc.consent_version }
      : null,
    records: rows,
    social: exported.social,
    push: exported.push,
    csv,
  };
}
