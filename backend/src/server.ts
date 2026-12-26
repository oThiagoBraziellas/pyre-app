import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { createApp } from './app.ts';
import { loadConfig } from './config.ts';
import { sweepReminders } from './push.ts';
import { makeWebPushSender } from './fn/functions.ts';

// A versão vem do arquivo VERSION da própria release (assim o rollback reporta a versão certa).
const versionFile = join(dirname(fileURLToPath(import.meta.url)), 'VERSION');
if (existsSync(versionFile)) process.env.VERSION = readFileSync(versionFile, 'utf8').trim();
const cfg = loadConfig();
const pool = new pg.Pool(cfg.db);
pool.on('error', (e) => console.error('pool:', e.message));
const server = createServer(createApp({ pool, cfg }));
server.requestTimeout = 30_000;
server.headersTimeout = 15_000;
server.listen(cfg.port, '127.0.0.1', () => console.log(`PYRE API ${cfg.version} em 127.0.0.1:${cfg.port}`));
const sender = makeWebPushSender(cfg);
const reminders = setInterval(() => { void sweepReminders(pool, new Date(), sender).catch((e) => console.error('lembretes:', e)); }, 60_000);
reminders.unref();

const stop = () => {
  clearInterval(reminders);
  server.close(() => pool.end().finally(() => process.exit(0)));
  setTimeout(() => process.exit(0), 8000).unref();
};
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
