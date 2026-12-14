import { readFileSync } from 'node:fs';
import type { PoolConfig } from 'pg';

export interface Config {
  port: number;
  version: string;
  publicUrl: string;
  jwtSecret: Uint8Array;
  trustProxy: boolean;
  db: PoolConfig;
  vapid: { publicKey: string; privateKey: string; subject: string };
  mealVisionApiKey: string;
  mealVisionProvider: string;
  authRateLimitPerMin: number;
  userRateLimitPerMin: number;
  appUrl: string;
  mailFrom: string;
  requireEmailVerification: boolean;
  chatModel: string;
  minAppVersion: string;
}

function req(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`variável de ambiente ausente: ${name}`);
  return v;
}

export function dbConfig(user: 'app' | 'admin'): PoolConfig {
  if (process.env.DATABASE_URL && user === 'app') return { connectionString: process.env.DATABASE_URL };
  if (process.env.DATABASE_ADMIN_URL && user === 'admin') return { connectionString: process.env.DATABASE_ADMIN_URL };
  const caPath = process.env.DB_SSL_CA;
  return {
    host: req('DB_HOST'),
    port: Number(process.env.DB_PORT ?? 5432),
    database: process.env.DB_NAME ?? 'pyre',
    user: user === 'app' ? (process.env.DB_APP_USER ?? 'pyre_app') : (process.env.DB_ADMIN_USER ?? 'pyreadmin'),
    password: user === 'app' ? req('DB_APP_PASSWORD') : req('DB_ADMIN_PASSWORD'),
    ssl: caPath ? { ca: readFileSync(caPath, 'utf8'), rejectUnauthorized: true } : undefined,
  };
}

export function loadConfig(): Config {
  const secret = req('JWT_SECRET');
  if (secret.length < 32) throw new Error('JWT_SECRET curto demais');
  return {
    port: Number(process.env.PORT ?? 8080),
    version: process.env.VERSION ?? 'dev',
    publicUrl: (process.env.PUBLIC_URL ?? 'http://localhost:8080').replace(/\/$/, ''),
    jwtSecret: new TextEncoder().encode(secret),
    trustProxy: process.env.TRUST_PROXY === '1',
    db: { ...dbConfig('app'), max: 10, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 5_000 },
    vapid: {
      publicKey: process.env.VAPID_PUBLIC_KEY ?? '',
      privateKey: process.env.VAPID_PRIVATE_KEY ?? '',
      subject: process.env.VAPID_SUBJECT || (process.env.PUBLIC_URL ?? 'https://localhost'),
    },
    mealVisionApiKey: process.env.MEAL_VISION_API_KEY ?? '',
    mealVisionProvider: process.env.MEAL_VISION_PROVIDER ?? 'bedrock',
    authRateLimitPerMin: Number(process.env.AUTH_RATE_LIMIT_PER_MIN ?? 10),
    userRateLimitPerMin: Number(process.env.USER_RATE_LIMIT_PER_MIN ?? 240),
    appUrl: (process.env.APP_URL ?? 'https://pyre-app-pied.vercel.app').replace(/\/$/, ''),
    mailFrom: process.env.MAIL_FROM ?? '',
    requireEmailVerification: process.env.REQUIRE_EMAIL_VERIFICATION !== '0',
    chatModel: process.env.CHAT_MODEL ?? 'global.anthropic.claude-haiku-4-5-20251001-v1:0',
    minAppVersion: process.env.MIN_APP_VERSION ?? '1.0.0',
  };
}
