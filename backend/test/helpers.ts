import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import pg from 'pg';
import { createApp, type Deps } from '../src/app.ts';
import type { Config } from '../src/config.ts';
import { migrate } from '../src/migrate.ts';

export interface TestApi {
  base: string;
  pool: pg.Pool;
  sent: { endpoint: string; payload: string }[];
  close: () => Promise<void>;
  call: (method: string, path: string, opts?: { token?: string; body?: unknown }) => Promise<{ status: number; json: any }>;
}

export async function startApi(overrides: Partial<Config> = {}, deps: Partial<Deps> = {}): Promise<TestApi> {
  const admin = process.env.TEST_ADMIN_URL;
  if (!admin) throw new Error('rode via test/run-integration.sh (TEST_ADMIN_URL ausente)');
  process.env.DATABASE_ADMIN_URL = admin;
  await migrate({ appUser: 'pyre_app', appPassword: process.env.TEST_APP_PASSWORD!, log: () => {} });
  const pool = new pg.Pool({ connectionString: process.env.TEST_APP_URL });
  const sent: TestApi['sent'] = [];
  const cfg: Config = {
    port: 0,
    version: 'test',
    publicUrl: 'https://api.teste',
    jwtSecret: new TextEncoder().encode('x'.repeat(64)),
    trustProxy: false,
    db: {},
    vapid: { publicKey: 'BPUBLICA', privateKey: 'privada', subject: 'mailto:t@t' },
    mealVisionApiKey: '',
    mealVisionProvider: 'gemini',
    authRateLimitPerMin: 1000,
    ...overrides,
  };
  const server: Server = createServer(
    createApp({
      pool,
      cfg,
      log: () => {},
      pushSender: async (s, payload) => {
        if (s.endpoint.includes('gone')) throw Object.assign(new Error('gone'), { statusCode: 410 });
        sent.push({ endpoint: s.endpoint, payload });
      },
      ...deps,
    }),
  );
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return {
    base,
    pool,
    sent,
    close: async () => {
      await new Promise<void>((r) => server.close(() => r()));
      await pool.end();
    },
    call: async (method, path, opts = {}) => {
      const headers: Record<string, string> = {};
      if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
      if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
      const res = await fetch(base + path, { method, headers, body: opts.body === undefined ? undefined : JSON.stringify(opts.body) });
      const text = await res.text();
      return { status: res.status, json: text ? JSON.parse(text) : null };
    },
  };
}

let n = 0;
export async function newUser(api: TestApi) {
  const email = `u${Date.now()}${n++}@teste.com`;
  const r = await api.call('POST', '/auth/signup', { body: { email, password: 'senha-forte-1', name: 'Teste' } });
  if (r.status !== 201) throw new Error(JSON.stringify(r));
  return { email, token: r.json.token as string, userId: r.json.userId as string };
}
