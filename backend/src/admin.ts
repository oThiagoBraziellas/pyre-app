import pg from 'pg';
import { dbConfig } from './config.ts';

// Uso: node admin.mjs delete-user <email> | stats
const [cmd, arg] = process.argv.slice(2);
const client = new pg.Client(dbConfig('admin'));
await client.connect();
try {
  if (cmd === 'delete-user' && arg) {
    const r = await client.query('delete from users where email = $1', [arg.trim().toLowerCase()]);
    console.log(`usuários apagados: ${r.rowCount}`);
  } else if (cmd === 'stats') {
    const r = await client.query(`select (select count(*) from users) as usuarios,
      (select count(*) from docs) as registros`);
    console.log(JSON.stringify(r.rows[0]));
  } else {
    console.error('uso: admin delete-user <email> | stats');
    process.exitCode = 2;
  }
} finally {
  await client.end();
}
