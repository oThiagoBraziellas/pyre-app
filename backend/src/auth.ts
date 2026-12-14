import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import type { Pool } from 'pg';
import { HttpError, bad, isObject } from './http.ts';

const ISSUER = 'pyre-api';
const AUDIENCE = 'pyre-app';
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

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

/** Devolve o user_id do JWT do header Authorization ou lança 401. */
export async function requireUser(authHeader: string | undefined, secret: Uint8Array): Promise<string> {
  const m = /^Bearer\s+(.+)$/i.exec(authHeader ?? '');
  if (!m?.[1]) throw new HttpError(401, 'nao_autenticado', 'Faça login para continuar.');
  try {
    const { payload } = await jwtVerify(m[1], secret, { issuer: ISSUER, audience: AUDIENCE, algorithms: ['HS256'] });
    if (typeof payload.sub !== 'string') throw new Error('sub');
    return payload.sub;
  } catch {
    throw new HttpError(401, 'token_invalido', 'Sessão expirada ou inválida. Entre de novo.');
  }
}

function parseCredentials(body: unknown): { email: string; password: string; name: string | null } {
  if (!isObject(body)) throw bad('corpo_invalido', 'Envie e-mail e senha.');
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim().slice(0, 120) : null;
  if (!EMAIL_RE.test(email)) throw bad('email_invalido', 'E-mail inválido.');
  if (password.length < 8 || password.length > 200) throw bad('senha_invalida', 'A senha precisa ter de 8 a 200 caracteres.');
  return { email, password, name };
}

export async function signup(pool: Pool, secret: Uint8Array, body: unknown) {
  const { email, password, name } = parseCredentials(body);
  const hash = await bcrypt.hash(password, 10);
  const r = await pool.query<{ id: string }>(
    `insert into users (email, password_hash, name) values ($1, $2, $3)
     on conflict (email) do nothing returning id`,
    [email, hash, name],
  );
  const row = r.rows[0];
  if (!row) throw new HttpError(409, 'email_em_uso', 'Já existe uma conta com este e-mail.');
  return { token: await issueToken(row.id, secret), userId: row.id };
}

// Hash fixo para gastar o mesmo tempo quando o e-mail não existe.
const DUMMY_HASH = bcrypt.hashSync('pyre-senha-inexistente', 10);

export async function login(pool: Pool, secret: Uint8Array, body: unknown) {
  if (!isObject(body)) throw bad('corpo_invalido', 'Envie e-mail e senha.');
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password.slice(0, 200) : '';
  const r = await pool.query<{ id: string; password_hash: string }>(
    'select id, password_hash from users where email = $1',
    [email],
  );
  const row = r.rows[0];
  const ok = await bcrypt.compare(password, row?.password_hash ?? DUMMY_HASH);
  if (!row || !ok) throw new HttpError(401, 'credenciais_invalidas', 'E-mail ou senha incorretos.');
  return { token: await issueToken(row.id, secret), userId: row.id };
}

export async function me(pool: Pool, userId: string) {
  const r = await pool.query<{ id: string; email: string; name: string | null }>(
    'select id, email, name from users where id = $1',
    [userId],
  );
  const row = r.rows[0];
  if (!row) throw new HttpError(401, 'token_invalido', 'Conta não encontrada. Entre de novo.');
  return { userId: row.id, email: row.email, name: row.name };
}
