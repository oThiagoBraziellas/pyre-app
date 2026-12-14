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
  mails: { to: string; subject: string; text: string }[];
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
  const mails: TestApi['mails'] = [];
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
    userRateLimitPerMin: 10000,
    appUrl: 'https://app.teste',
    mailFrom: 'teste@teste',
    requireEmailVerification: true,
    chatModel: 'teste',
    minAppVersion: '1.0.0',
    ...overrides,
  };
  const server: Server = createServer(
    createApp({
      pool,
      cfg,
      log: () => {},
      mail: async (m) => { mails.push({ to: m.to, subject: m.subject, text: m.text }); },
      chatModel: async (_sys, msgs) => `eco: ${msgs[msgs.length - 1]!.text.slice(-40)}`,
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
    mails,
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
export function tokenFromMail(api: TestApi, to: string): string {
  const m = [...api.mails].reverse().find((x) => x.to === to);
  const t = m && /token=([A-Za-z0-9_-]+)/.exec(m.text)?.[1];
  if (!t) throw new Error(`sem e-mail com link para ${to}`);
  return t;
}

export async function newUser(api: TestApi, opts: { verify?: boolean } = {}) {
  const email = `u${Date.now()}${n++}@teste.com`;
  const r = await api.call('POST', '/auth/signup', { body: { email, password: 'senha-forte-1', name: 'Teste', consent: true, adult: true } });
  if (r.status !== 201) throw new Error(JSON.stringify(r));
  if (opts.verify !== false) {
    const v = await api.call('POST', '/auth/verify-email', { body: { token: tokenFromMail(api, email) } });
    if (v.status !== 200) throw new Error(JSON.stringify(v));
  }
  return { email, token: r.json.token as string, userId: r.json.userId as string };
}
