import type { IncomingMessage, ServerResponse } from 'node:http';

export class HttpError extends Error {
  status: number;
  code: string;
  extra?: Record<string, unknown>;
  constructor(status: number, code: string, message: string, extra?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

export const bad = (code: string, message: string) => new HttpError(400, code, message);

export interface Ctx {
  req: IncomingMessage;
  res: ServerResponse;
  url: URL;
  params: Record<string, string>;
  ip: string;
  body: () => Promise<unknown>;
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization,Content-Type',
  'Access-Control-Max-Age': '86400',
};

export function send(res: ServerResponse, status: number, payload?: unknown): void {
  if (payload instanceof MediaResponse) {
    res.writeHead(status, { ...CORS, 'Content-Type': 'image/jpeg', 'Content-Length': String(payload.bytes.length),
      'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' }).end(payload.bytes);
    return;
  }
  const headers: Record<string, string> = { ...CORS, 'Cache-Control': 'no-store' };
  if (payload === undefined) {
    res.writeHead(status, headers).end();
    return;
  }
  const body = JSON.stringify(payload);
  headers['Content-Type'] = 'application/json; charset=utf-8';
  headers['Content-Length'] = String(Buffer.byteLength(body));
  res.writeHead(status, headers).end(body);
}

export class MediaResponse {
  constructor(public bytes: Buffer) {}
}

export function sendError(res: ServerResponse, err: HttpError): void {
  send(res, err.status, { error: err.code, message: err.message, ...(err.extra ?? {}) });
}

// O Postgres recusa caractere nulo e emoji cortado ao meio.
const storable = (_: string, v: unknown) => (typeof v === 'string' ? v.replace(/[\0\ud800-\udfff]/gu, '') : v);

export function readJson(req: IncomingMessage, limitBytes: number): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const ct = req.headers['content-type'] ?? '';
    if (ct && !ct.includes('application/json')) {
      reject(new HttpError(415, 'tipo_invalido', 'Envie o corpo como application/json.'));
      req.resume();
      return;
    }
    let size = 0;
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => {
      size += c.length;
      if (size > limitBytes) {
        // Descarta o resto sem guardar, para a resposta 413 chegar a quem enviou.
        chunks.length = 0;
        reject(new HttpError(413, 'muito_grande', 'Corpo da requisição grande demais.'));
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      if (size > limitBytes) return;
      if (size === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'), storable));
      } catch {
        reject(bad('json_invalido', 'JSON inválido.'));
      }
    });
    req.on('error', reject);
  });
}

export function clientIp(req: IncomingMessage, trustProxy: boolean): string {
  if (trustProxy) {
    const xff = req.headers['x-forwarded-for'];
    const v = Array.isArray(xff) ? xff.join(',') : xff;
    if (v) {
      const parts = v.split(',').map((s) => s.trim()).filter(Boolean);
      const last = parts[parts.length - 1];
      if (last) return last;
    }
  }
  return req.socket.remoteAddress ?? 'desconhecido';
}

export function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Data local (America/Sao_Paulo) no formato YYYY-MM-DD, usada nas cotas diárias. */
export function localDay(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(now);
}
