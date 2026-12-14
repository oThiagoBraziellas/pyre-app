import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import type { Pool } from 'pg';
import { type MailSender, resetMail, verifyMail } from './email.ts';
import { HttpError, bad, isObject } from './http.ts';

const ISSUER = 'pyre-api';
const AUDIENCE = 'pyre-app';
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
export const CONSENT_VERSION = '2026-12-14';
const VERIFY_TTL_H = 48;
const RESET_TTL_H = 1;

const sha = (s: string) => createHash('sha256').update(s).digest('hex');

export interface AuthDeps {
  pool: Pool;
  secret: Uint8Array;
  appUrl: string;
  mail: MailSender;
  log: (m: string) => void;
}

export interface SessionUser { userId: string; verified: boolean }

export async function issueToken(userId: string, secret: Uint8Array): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(userId)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(secret);
}

/**
 * Valida o JWT e confere no banco que a conta existe e que o token é posterior à última troca de senha
 * (trocar ou redefinir a senha encerra as outras sessões).
 */
export async function requireUser(authHeader: string | undefined, secret: Uint8Array, pool: Pool): Promise<SessionUser> {
  const m = /^Bearer\s+(.+)$/i.exec(authHeader ?? '');
  if (!m?.[1]) throw new HttpError(401, 'nao_autenticado', 'Faça login para continuar.');
  let sub: string;
  let iat: number;
  try {
    const { payload } = await jwtVerify(m[1], secret, { issuer: ISSUER, audience: AUDIENCE, algorithms: ['HS256'] });
    if (typeof payload.sub !== 'string' || typeof payload.iat !== 'number') throw new Error('claims');
    sub = payload.sub;
    iat = payload.iat;
  } catch {
    throw new HttpError(401, 'token_invalido', 'Sessão expirada ou inválida. Entre de novo.');
  }
  const r = await pool.query<{ verified: boolean; changed: string }>(
    `select email_verified_at is not null as verified, floor(extract(epoch from password_changed_at))::bigint as changed
     from users where id = $1`,
    [sub],
  );
  const row = r.rows[0];
  if (!row || iat < Number(row.changed)) throw new HttpError(401, 'token_invalido', 'Sessão expirada ou inválida. Entre de novo.');
  return { userId: sub, verified: row.verified };
}

function parseEmail(v: unknown): string {
  const email = typeof v === 'string' ? v.trim().toLowerCase() : '';
  if (!EMAIL_RE.test(email)) throw bad('email_invalido', 'E-mail inválido.');
  return email;
}

function parsePassword(v: unknown, field = 'senha'): string {
  const p = typeof v === 'string' ? v : '';
  if (p.length < 8 || p.length > 200) throw bad('senha_invalida', `A ${field} precisa ter de 8 a 200 caracteres.`);
  if (/^(.)\1+$/.test(p) || /^(12345678|password|senha123|abcdefgh)/i.test(p))
    throw bad('senha_fraca', 'Escolha uma senha menos previsível.');
  return p;
}

async function audit(pool: Pool, userId: string | null, action: string, ip?: string) {
  await pool.query('insert into audit_log (user_id, action, ip) values ($1, $2, $3)', [userId, action, ip ?? null]).catch(() => {});
}

async function createEmailToken(pool: Pool, userId: string, purpose: 'verify' | 'reset', ttlHours: number) {
  const token = randomBytes(32).toString('base64url');
  await pool.query(`update email_tokens set used_at = now() where user_id = $1 and purpose = $2 and used_at is null`, [userId, purpose]);
  await pool.query(
    `insert into email_tokens (user_id, purpose, token_hash, expires_at) values ($1, $2, $3, now() + make_interval(hours => $4))`,
    [userId, purpose, sha(token), ttlHours],
  );
  return token;
}

async function consumeEmailToken(pool: Pool, token: unknown, purpose: 'verify' | 'reset'): Promise<string> {
  if (typeof token !== 'string' || token.length < 20 || token.length > 100) throw bad('link_invalido', 'Link inválido.');
  const r = await pool.query<{ user_id: string }>(
    `update email_tokens set used_at = now()
     where token_hash = $1 and purpose = $2 and used_at is null and expires_at > now()
     returning user_id`,
    [sha(token), purpose],
  );
  const row = r.rows[0];
  if (!row) throw new HttpError(400, 'link_expirado', 'Este link expirou ou já foi usado. Peça um novo.');
  return row.user_id;
}

async function sendVerify(d: AuthDeps, userId: string, email: string) {
  const token = await createEmailToken(d.pool, userId, 'verify', VERIFY_TTL_H);
  await d.mail(verifyMail(email, `${d.appUrl}/verificar?token=${token}`));
}

export async function signup(d: AuthDeps, body: unknown, ip?: string) {
  if (!isObject(body)) throw bad('corpo_invalido', 'Envie e-mail e senha.');
  const email = parseEmail(body.email);
  const password = parsePassword(body.password);
  if (body.consent !== true) throw bad('consentimento', 'Para criar a conta, aceite os termos e a política de privacidade.');
  if (body.adult !== true) throw bad('idade', 'O PYRE é para maiores de 18 anos.');
  const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim().slice(0, 120) : null;
  const hash = await bcrypt.hash(password, 11);
  const r = await d.pool.query<{ id: string }>(
    `insert into users (email, password_hash, name, consent_at, consent_version, last_login_at)
     values ($1, $2, $3, now(), $4, now())
     on conflict (email) do nothing returning id`,
    [email, hash, name, CONSENT_VERSION],
  );
  const row = r.rows[0];
  if (!row) throw new HttpError(409, 'email_em_uso', 'Já existe uma conta com este e-mail. Entre ou redefina a senha.');
  let emailSent = true;
  try {
    await sendVerify(d, row.id, email);
  } catch (e) {
    emailSent = false;
    d.log(`falha ao enviar verificação: ${(e as Error).message}`);
  }
  await audit(d.pool, row.id, 'signup', ip);
  return { token: await issueToken(row.id, d.secret), userId: row.id, email, emailVerified: false, emailSent };
}

// Hash fixo para gastar o mesmo tempo quando o e-mail não existe.
const DUMMY_HASH = bcrypt.hashSync('pyre-senha-inexistente', 11);

export async function login(d: AuthDeps, body: unknown, ip?: string) {
  if (!isObject(body)) throw bad('corpo_invalido', 'Envie e-mail e senha.');
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password.slice(0, 200) : '';
  const r = await d.pool.query<{ id: string; password_hash: string; verified: boolean }>(
    'select id, password_hash, email_verified_at is not null as verified from users where email = $1',
    [email],
  );
  const row = r.rows[0];
  const ok = await bcrypt.compare(password, row?.password_hash ?? DUMMY_HASH);
  if (!row || !ok) throw new HttpError(401, 'credenciais_invalidas', 'E-mail ou senha incorretos.');
  await d.pool.query('update users set last_login_at = now() where id = $1', [row.id]);
  await audit(d.pool, row.id, 'login', ip);
  return { token: await issueToken(row.id, d.secret), userId: row.id, email, emailVerified: row.verified };
}

export async function me(pool: Pool, userId: string) {
  const r = await pool.query<{ id: string; email: string; name: string | null; verified: boolean; created_at: Date }>(
    'select id, email, name, email_verified_at is not null as verified, created_at from users where id = $1',
    [userId],
  );
  const row = r.rows[0];
  if (!row) throw new HttpError(401, 'token_invalido', 'Conta não encontrada. Entre de novo.');
  return { userId: row.id, email: row.email, name: row.name, emailVerified: row.verified, createdAt: row.created_at.toISOString() };
}

export async function refresh(d: AuthDeps, userId: string) {
  return { token: await issueToken(userId, d.secret) };
}

export async function resendVerification(d: AuthDeps, userId: string) {
  const r = await d.pool.query<{ email: string; verified: boolean }>(
    'select email, email_verified_at is not null as verified from users where id = $1',
    [userId],
  );
  const row = r.rows[0];
  if (!row) throw new HttpError(401, 'token_invalido', 'Conta não encontrada.');
  if (row.verified) return { sent: false, alreadyVerified: true };
  try {
    await sendVerify(d, userId, row.email);
  } catch (e) {
    d.log(`falha ao reenviar verificação: ${(e as Error).message}`);
    throw new HttpError(503, 'email_indisponivel', 'Não conseguimos enviar o e-mail agora. Tente de novo em alguns minutos.');
  }
  return { sent: true };
}

export async function verifyEmail(d: AuthDeps, body: unknown) {
  const userId = await consumeEmailToken(d.pool, isObject(body) ? body.token : undefined, 'verify');
  await d.pool.query('update users set email_verified_at = coalesce(email_verified_at, now()) where id = $1', [userId]);
  await audit(d.pool, userId, 'verify_email');
  return { verified: true };
}

export async function forgot(d: AuthDeps, body: unknown, ip?: string) {
  const email = parseEmail(isObject(body) ? body.email : undefined);
  const r = await d.pool.query<{ id: string }>('select id from users where email = $1', [email]);
  const row = r.rows[0];
  if (row) {
    try {
      const token = await createEmailToken(d.pool, row.id, 'reset', RESET_TTL_H);
      await d.mail(resetMail(email, `${d.appUrl}/redefinir-senha?token=${token}`));
      await audit(d.pool, row.id, 'forgot', ip);
    } catch (e) {
      d.log(`falha ao enviar redefinição: ${(e as Error).message}`);
    }
  }
  // Mesma resposta exista ou não a conta.
  return { sent: true };
}

export async function resetPassword(d: AuthDeps, body: unknown, ip?: string) {
  if (!isObject(body)) throw bad('corpo_invalido', 'Envie o link e a nova senha.');
  const password = parsePassword(body.password, 'nova senha');
  const userId = await consumeEmailToken(d.pool, body.token, 'reset');
  const hash = await bcrypt.hash(password, 11);
  // Redefinir pelo e-mail também comprova o endereço.
  await d.pool.query(
    `update users set password_hash = $2, password_changed_at = now(), email_verified_at = coalesce(email_verified_at, now())
     where id = $1`,
    [userId, hash],
  );
  await audit(d.pool, userId, 'reset_password', ip);
  await new Promise((r) => setTimeout(r, 1100)); // o token novo precisa ser emitido depois da troca
  return { token: await issueToken(userId, d.secret), userId };
}

export async function changePassword(d: AuthDeps, userId: string, body: unknown, ip?: string) {
  if (!isObject(body)) throw bad('corpo_invalido', 'Envie a senha atual e a nova.');
  const current = typeof body.current === 'string' ? body.current.slice(0, 200) : '';
  const next = parsePassword(body.password, 'nova senha');
  const r = await d.pool.query<{ password_hash: string }>('select password_hash from users where id = $1', [userId]);
  const row = r.rows[0];
  if (!row || !(await bcrypt.compare(current, row.password_hash))) throw new HttpError(401, 'senha_incorreta', 'A senha atual está incorreta.');
  await d.pool.query('update users set password_hash = $2, password_changed_at = now() where id = $1', [userId, await bcrypt.hash(next, 11)]);
  await audit(d.pool, userId, 'change_password', ip);
  await new Promise((r) => setTimeout(r, 1100));
  return { token: await issueToken(userId, d.secret) };
}

export async function deleteAccount(d: AuthDeps, userId: string, body: unknown, ip?: string) {
  const password = isObject(body) && typeof body.password === 'string' ? body.password.slice(0, 200) : '';
  const r = await d.pool.query<{ password_hash: string }>('select password_hash from users where id = $1', [userId]);
  const row = r.rows[0];
  if (!row) throw new HttpError(401, 'token_invalido', 'Conta não encontrada.');
  if (!(await bcrypt.compare(password, row.password_hash))) throw new HttpError(401, 'senha_incorreta', 'Senha incorreta.');
  await d.pool.query('delete from users where id = $1', [userId]);
  await audit(d.pool, null, 'delete_account', ip);
  return { deleted: true };
}
