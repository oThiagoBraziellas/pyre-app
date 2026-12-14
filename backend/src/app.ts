import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Pool } from 'pg';
import * as account from './account.ts';
import * as auth from './auth.ts';
import { type MailSender, makeSesSender } from './email.ts';
import { type ChatModel, chat, makeBedrockChat } from './fn/assistant.ts';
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
  mail?: MailSender;
  chatModel?: ChatModel;
}

type Handler = (c: {
  req: IncomingMessage;
  url: URL;
  params: Record<string, string>;
  ip: string;
  user: (opts?: { allowUnverified?: boolean }) => Promise<string>;
  body: (limit?: number) => Promise<unknown>;
}) => Promise<[number, unknown]>;

interface Route { method: string; pattern: RegExp; keys: string[]; handler: Handler }

const MB = 1024 * 1024;

export function createApp(deps: Deps) {
  const { pool, cfg } = deps;
  const log = deps.log ?? ((m: string) => console.log(m));
  const sender = deps.pushSender ?? fn.makeWebPushSender(cfg);
  const authLimiter = new RateLimiter(cfg.authRateLimitPerMin);
  const userLimiter = new RateLimiter(cfg.userRateLimitPerMin);
  const mail = deps.mail ?? makeSesSender(cfg.mailFrom, log);
  const chatModel = deps.chatModel ?? makeBedrockChat(cfg.chatModel);
  const ad: auth.AuthDeps = { pool, secret: cfg.jwtSecret, appUrl: cfg.appUrl, mail, log };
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
  add('GET', '/config', async () => ok({ minAppVersion: cfg.minAppVersion, requireEmailVerification: cfg.requireEmailVerification }));
  add('POST', '/auth/signup', limited(async (c) => [201, await auth.signup(ad, await c.body(), c.ip)]));
  add('POST', '/auth/login', limited(async (c) => ok(await auth.login(ad, await c.body(), c.ip))));
  add('GET', '/auth/me', async (c) => ok(await auth.me(pool, await c.user({ allowUnverified: true }))));
  add('POST', '/auth/refresh', async (c) => ok(await auth.refresh(ad, await c.user({ allowUnverified: true }))));
  add('POST', '/auth/resend-verification', limited(async (c) => ok(await auth.resendVerification(ad, await c.user({ allowUnverified: true })))));
  add('POST', '/auth/verify-email', limited(async (c) => ok(await auth.verifyEmail(ad, await c.body()))));
  add('POST', '/auth/forgot', limited(async (c) => ok(await auth.forgot(ad, await c.body(), c.ip))));
  add('POST', '/auth/reset', limited(async (c) => ok(await auth.resetPassword(ad, await c.body(), c.ip))));
  add('POST', '/auth/change-password', limited(async (c) =>
    ok(await auth.changePassword(ad, await c.user({ allowUnverified: true }), await c.body(), c.ip))));
  add('GET', '/account/export', async (c) => ok(await account.exportData(pool, await c.user({ allowUnverified: true }))));
  add('POST', '/account/delete', limited(async (c) =>
    ok(await auth.deleteAccount(ad, await c.user({ allowUnverified: true }), await c.body(), c.ip))));
  add('POST', '/fn/assistant', async (c) => {
    const userId = await c.user();
    return ok(await chat(pool, userId, await c.body(64 * 1024), chatModel));
  });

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
      const path = url.pathname.replace(/^\/v1(?=\/)/, '');
      const candidates = routes.filter((r) => r.pattern.test(path));
      if (!candidates.length) throw new HttpError(404, 'nao_encontrado', 'Rota não encontrada.');
      const route = candidates.find((r) => r.method === method);
      if (!route) throw new HttpError(405, 'metodo_invalido', 'Método não permitido.');
      const m = route.pattern.exec(path)!;
      const params: Record<string, string> = {};
      route.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1] ?? '')));
      let session: Promise<auth.SessionUser> | undefined;
      const [st, payload] = await route.handler({
        req,
        url,
        params,
        ip: clientIp(req, cfg.trustProxy),
        user: async (opts) => {
          const u = await (session ??= auth.requireUser(req.headers.authorization, cfg.jwtSecret, pool));
          if (!userLimiter.allow(`u:${u.userId}`)) throw new HttpError(429, 'muitas_requisicoes', 'Muitas requisições. Espere um minuto.');
          if (cfg.requireEmailVerification && !u.verified && !opts?.allowUnverified)
            throw new HttpError(403, 'email_nao_verificado', 'Confirme seu e-mail para continuar. Enviamos um link para a sua caixa de entrada.');
          return u.userId;
        },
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
