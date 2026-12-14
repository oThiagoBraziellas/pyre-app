import pg from 'pg';
import { dbConfig } from './config.ts';

// Uso: node admin.mjs delete-user <email>   (apaga o usuário e, em cascata, todos os dados dele)
const [cmd, arg] = process.argv.slice(2);
if (cmd !== 'delete-user' || !arg) {
  console.error('uso: admin delete-user <email>');
  process.exit(2);
}
const client = new pg.Client(dbConfig('admin'));
await client.connect();
const r = await client.query('delete from users where email = $1', [arg.trim().toLowerCase()]);
console.log(`usuários apagados: ${r.rowCount}`);
await client.end();
