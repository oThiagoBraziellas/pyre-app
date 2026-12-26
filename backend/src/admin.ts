import pg from 'pg';
import { dbConfig } from './config.ts';
import { leaveSocialInTransaction } from './social.ts';

// Uso: node admin.mjs delete-user <email> | stats
const [cmd, arg, item] = process.argv.slice(2);
const client = new pg.Client(dbConfig('admin'));
await client.connect();
try {
  if (cmd === 'delete-user' && arg) {
    await client.query('begin');
    try {
      const user = await client.query('select id from users where email=$1 for update', [arg.trim().toLowerCase()]);
      if (user.rowCount) await leaveSocialInTransaction(client, user.rows[0]!.id);
      const r = await client.query('delete from users where email = $1', [arg.trim().toLowerCase()]);
      await client.query('commit');
      console.log(`usuários apagados: ${r.rowCount}`);
    } catch (e) { await client.query('rollback'); throw e; }
  } else if (cmd === 'moderator' && arg && (item === 'on' || item === 'off')) {
    const r = await client.query('update users set moderator=$2 where email=$1',[arg.trim().toLowerCase(),item==='on']);
    console.log(`usuários atualizados: ${r.rowCount}`);
  } else if (cmd === 'reports') {
    const r = await client.query(`select r.target,r.target_id,count(*)::int reports,array_agg(r.reason order by r.created_at) reasons,min(r.created_at) first_report
      from social_reports r group by r.target,r.target_id order by first_report desc limit 100`);
    console.log(JSON.stringify(r.rows));
  } else if ((cmd === 'hide' || cmd === 'restore') && arg && item && /^(post|comentario|clube)$/.test(arg)
    && /^[0-9a-f-]{36}$/i.test(item)) {
    const table = ({ post: 'social_posts', comentario: 'social_comments', clube: 'social_clubs' } as const)[arg as 'post'|'comentario'|'clube'];
    const r = await client.query(`update ${table} set hidden_at=${cmd === 'hide' ? 'now()' : 'null'} where id=$1`, [item]);
    console.log(`registros atualizados: ${r.rowCount}`);
  } else if (cmd === 'stats') {
    const r = await client.query(`select (select count(*) from users) as usuarios,
      (select count(*) from docs) as registros`);
    console.log(JSON.stringify(r.rows[0]));
  } else {
    console.error('uso: admin delete-user <email> | moderator <email> on|off | stats | reports | hide|restore <post|comentario|clube> <id>');
    process.exitCode = 2;
  }
} finally {
  await client.end();
}
