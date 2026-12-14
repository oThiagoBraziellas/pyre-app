import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Pool } from 'pg';
import * as auth from './auth.ts';
import type { Config } from './config.ts';
import * as fn from './fn/functions.ts';
import { HttpError, clientIp, isObject, readJson, send, sendError } from './http.ts';
import { RateLimiter } from './ratelimit.ts';
import { type Resolver, fetchIcs } from './ssrf.ts';
import * as sync from './sync.ts';

export interface Deps {
  pool: Pool;
  cfg: Config;
  pushSender?: fn.PushSender;
  icalResolver?: Resolver;
  log?: (msg: string) => void;
}

type Handler = (c: {
  req: IncomingMessage;
  url: URL;
  params: Record<string, string>;
  ip: string;
  user: () => Promise<string>;
  body: (limit?: number) => Promise<unknown>;
}) => Promise<[number, unknown]>;

interface Route { method: string; pattern: RegExp; keys: string[]; handler: Handler }

const MB = 1024 * 1024;

export function createApp(deps: Deps) {
  const { pool, cfg } = deps;
  const log = deps.log ?? ((m: string) => console.log(m));
  const sender = deps.pushSender ?? fn.makeWebPushSender(cfg);
  const authLimiter = new RateLimiter(cfg.authRateLimitPerMin);
  const routes: Route[] = [];
  const add = (method: string, path: string, handler: Handler) => {
    const keys: string[] = [];
    const pattern = new RegExp(
      '^' + path.replace(/:([a-zA-Z]+)/g, (_m, k: string) => (keys.push(k), '([^/]+)')) + '/?$',
    );
    routes.push({ method, pattern, keys, handler });
  };
  const ok = (v: unknown): [number, unknown] => [200, v];

  add('GET', '/health', async () => {
    let db = false;
    try {
      await pool.query('select 1');
      db = true;
    } catch { /* db fora */ }
    return [db ? 200 : 503, { ok: db, db, version: cfg.version }];
  });

  const limited = (h: Handler): Handler => async (c) => {
    if (!authLimiter.allow(c.ip)) throw new HttpError(429, 'muitas_tentativas', 'Muitas tentativas. Espere um minuto.');
    return h(c);
  };
  add('POST', '/auth/signup', limited(async (c) => [201, await auth.signup(pool, cfg.jwtSecret, await c.body())]));
  add('POST', '/auth/login', limited(async (c) => ok(await auth.login(pool, cfg.jwtSecret, await c.body()))));
  add('GET', '/auth/me', limited(async (c) => ok(await auth.me(pool, await c.user()))));

  add('POST', '/sync/push', async (c) => {
    const userId = await c.user();
    return ok(await sync.push(pool, userId, await c.body(5 * MB)));
  });
  add('GET', '/sync/pull', async (c) => ok(await sync.pull(pool, await c.user(), c.url.searchParams.get('since'))));

  add('POST', '/fn/meal-vision', async (c) => {
    const userId = await c.user();
    return ok(await fn.mealVision(pool, cfg, userId, await c.body(10 * MB)));
  });
  add('GET', '/fn/push-key', async () => ok(fn.pushKey(cfg)));
  add('POST', '/fn/send-push', async (c) => {
    const userId = await c.user();
    return ok(await fn.sendPush(pool, cfg, userId, await c.body(), sender));
  });
  add('POST', '/fn/ical-proxy', async (c) => {
    await c.user();
    const b = await c.body();
    return ok({ ics: await fetchIcs(isObject(b) ? b.url : undefined, deps.icalResolver) });
  });
  add('POST', '/fn/token-issue', async (c) => {
    const userId = await c.user();
    return [201, await fn.issueScopedToken(pool, cfg, userId, await c.body())];
  });
  add('DELETE', '/fn/token-issue/:id', async (c) => ok(await fn.revokeScopedToken(pool, await c.user(), c.params.id ?? '')));
  add('GET', '/fn/widget-now', async (c) => ok(await fn.widgetNow(pool, c.url.searchParams.get('t'))));
  add('POST', '/fn/sleep-intake', async (c) =>
    ok(await fn.sleepIntake(pool, c.url.searchParams.get('t'), await c.body())),
  );

  return async function handle(req: IncomingMessage, res: ServerResponse) {
    const started = Date.now();
    const method = req.method ?? 'GET';
    let url: URL;
    try {
      url = new URL(req.url ?? '/', 'http://localhost');
    } catch {
      return sendError(res, new HttpError(400, 'url_invalida', 'URL inválida.'));
    }
    let status = 500;
    try {
      if (method === 'OPTIONS') {
        status = 204;
        return send(res, 204);
      }
      const candidates = routes.filter((r) => r.pattern.test(url.pathname));
      if (!candidates.length) throw new HttpError(404, 'nao_encontrado', 'Rota não encontrada.');
      const route = candidates.find((r) => r.method === method);
      if (!route) throw new HttpError(405, 'metodo_invalido', 'Método não permitido.');
      const m = route.pattern.exec(url.pathname)!;
      const params: Record<string, string> = {};
      route.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1] ?? '')));
      let uid: Promise<string> | undefined;
      const [st, payload] = await route.handler({
        req,
        url,
        params,
        ip: clientIp(req, cfg.trustProxy),
        user: () => (uid ??= auth.requireUser(req.headers.authorization, cfg.jwtSecret)),
        body: (limit = 1 * MB) => readJson(req, limit),
      });
      status = st;
      send(res, st, payload);
    } catch (e) {
      if (e instanceof HttpError) {
        status = e.status;
        sendError(res, e);
      } else if ((e as { code?: string }).code === '23503') {
        // FK: usuário do token não existe mais.
        status = 401;
        sendError(res, new HttpError(401, 'token_invalido', 'Conta não encontrada. Entre de novo.'));
      } else {
        status = 500;
        log(`erro ${method} ${url.pathname}: ${(e as Error).stack ?? e}`);
        sendError(res, new HttpError(500, 'erro_interno', 'Erro interno. Tente de novo.'));
      }
    } finally {
      // Log sem query string (tokens de widget/sleep vão na query).
      log(`${method} ${url.pathname} ${status} ${Date.now() - started}ms`);
    }
  };
}
