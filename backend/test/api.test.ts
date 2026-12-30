import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { newUser, startApi, tokenFromMail, type TestApi } from './helpers.ts';

let api: TestApi;
beforeAll(async () => { api = await startApi(); });
afterAll(async () => { await api.close(); });

const doc = (over: Record<string, unknown> = {}) => ({
  op_id: crypto.randomUUID(), collection: 'meals', id: 'm1', data: { kcal: 500 }, updated_at: 1000, deleted: false, ...over,
});

describe('saúde e CORS', () => {
  it('GET /health', async () => {
    const r = await api.call('GET', '/health');
    expect(r).toEqual({ status: 200, json: { ok: true, db: true, version: 'test' } });
  });
  it('preflight OPTIONS libera Authorization', async () => {
    const res = await fetch(api.base + '/sync/push', { method: 'OPTIONS', headers: { Origin: 'http://localhost:8081' } });
    expect(res.headers.get('access-control-allow-methods')).toContain('PUT');
    expect(res.status).toBe(204);
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
    expect(res.headers.get('access-control-allow-headers')).toContain('Authorization');
  });
  it('rota inexistente → 404 no formato de erro', async () => {
    const r = await api.call('GET', '/nada');
    expect(r.status).toBe(404);
    expect(r.json).toMatchObject({ error: 'nao_encontrado' });
  });
});

describe('auth', () => {
  it('signup, login e me', async () => {
    const u = await newUser(api);
    const dup = await api.call('POST', '/auth/signup', { body: { email: u.email.toUpperCase(), password: 'outra-senha-1', consent: true, adult: true } });
    expect(dup.status).toBe(409);
    expect(dup.json.error).toBe('email_em_uso');
    const bad = await api.call('POST', '/auth/login', { body: { email: u.email, password: 'errada-123' } });
    expect(bad.status).toBe(401);
    expect(bad.json.error).toBe('credenciais_invalidas');
    const ok = await api.call('POST', '/auth/login', { body: { email: u.email, password: 'senha-forte-1' } });
    expect(ok.status).toBe(200);
    expect(ok.json.userId).toBe(u.userId);
    const me = await api.call('GET', '/auth/me', { token: ok.json.token });
    expect(me.json).toMatchObject({ userId: u.userId, email: u.email, name: 'Teste', emailVerified: true });
  });
  it('rejeita sem token e com token adulterado', async () => {
    expect((await api.call('GET', '/sync/pull')).status).toBe(401);
    const u = await newUser(api);
    expect((await api.call('GET', '/sync/pull', { token: u.token + 'x' })).status).toBe(401);
  });
  it('valida e-mail e senha', async () => {
    expect((await api.call('POST', '/auth/signup', { body: { email: 'x', password: '12345678' } })).json.error).toBe('email_invalido');
    expect((await api.call('POST', '/auth/signup', { body: { email: 'a@b.com', password: '123' } })).json.error).toBe('senha_invalida');
    expect((await api.call('POST', '/auth/signup', { body: { email: 'a@b.com', password: 'boa-senha-9' } })).json.error).toBe('consentimento');
    expect((await api.call('POST', '/auth/signup', { body: { email: 'a@b.com', password: 'boa-senha-9', consent: true } })).json.error).toBe('idade');
  });
  it('rate limit em /auth/*', async () => {
    const limited = await startApi({ authRateLimitPerMin: 3 });
    try {
      const codes: number[] = [];
      for (let i = 0; i < 5; i++)
        codes.push((await limited.call('POST', '/auth/login', { body: { email: 'z@z.com', password: 'qualquer-1' } })).status);
      expect(codes.slice(0, 3)).toEqual([401, 401, 401]);
      expect(codes.slice(3)).toEqual([429, 429]);
    } finally { await limited.close(); }
  });
});

describe('sync', () => {
  it('push/pull idempotente por op_id', async () => {
    const u = await newUser(api);
    const op = doc();
    const a = await api.call('POST', '/sync/push', { token: u.token, body: { ops: [op] } });
    expect(a.json).toEqual({ applied: [op.op_id] });
    const b = await api.call('POST', '/sync/push', { token: u.token, body: { ops: [op] } });
    expect(b.json).toEqual({ applied: [op.op_id] });
    const p = await api.call('GET', '/sync/pull?since=0', { token: u.token });
    expect(p.json.docs).toEqual([{ collection: 'meals', id: 'm1', data: { kcal: 500 }, updated_at: 1000, deleted: false }]);
    expect(typeof p.json.now).toBe('number');
    // Reenvio com o mesmo op_id e dados diferentes não altera nada.
    await api.call('POST', '/sync/push', { token: u.token, body: { ops: [{ ...op, data: { kcal: 1 }, updated_at: 9999 }] } });
    const p2 = await api.call('GET', '/sync/pull?since=0', { token: u.token });
    expect(p2.json.docs[0].data).toEqual({ kcal: 500 });
  });

  it('last-write-wins por updated_at (antigo é ignorado mas conta como aplicado)', async () => {
    const u = await newUser(api);
    await api.call('POST', '/sync/push', { token: u.token, body: { ops: [doc({ updated_at: 2000, data: { v: 'novo' } })] } });
    const old = doc({ updated_at: 1500, data: { v: 'velho' } });
    const r = await api.call('POST', '/sync/push', { token: u.token, body: { ops: [old] } });
    expect(r.json.applied).toEqual([old.op_id]);
    let p = await api.call('GET', '/sync/pull?since=0', { token: u.token });
    expect(p.json.docs[0].data).toEqual({ v: 'novo' });
    await api.call('POST', '/sync/push', { token: u.token, body: { ops: [doc({ updated_at: 3000, deleted: true, data: {} })] } });
    p = await api.call('GET', '/sync/pull?since=0', { token: u.token });
    expect(p.json.docs[0]).toMatchObject({ deleted: true, updated_at: 3000 });
  });

  it('pull incremental pelo cursor now', async () => {
    const u = await newUser(api);
    await api.call('POST', '/sync/push', { token: u.token, body: { ops: [doc({ id: 'a' })] } });
    // O cursor tem margem de 2 s (re-entrega docs recentes, inofensivo com LWW).
    await new Promise((r) => setTimeout(r, 2100));
    const p1 = await api.call('GET', '/sync/pull?since=0', { token: u.token });
    expect(p1.json.docs.map((d: any) => d.id)).toEqual(['a']);
    const p2 = await api.call('GET', `/sync/pull?since=${p1.json.now}`, { token: u.token });
    expect(p2.json.docs).toEqual([]);
    await api.call('POST', '/sync/push', { token: u.token, body: { ops: [doc({ id: 'b' })] } });
    const p3 = await api.call('GET', `/sync/pull?since=${p2.json.now}`, { token: u.token });
    expect(p3.json.docs.map((d: any) => d.id)).toEqual(['b']);
  });

  it('usuário A não lê nem sobrescreve docs do usuário B', async () => {
    const a = await newUser(api);
    const b = await newUser(api);
    await api.call('POST', '/sync/push', { token: b.token, body: { ops: [doc({ id: 'segredo', data: { dono: 'B' } })] } });
    const pa = await api.call('GET', '/sync/pull?since=0', { token: a.token });
    expect(pa.json.docs).toEqual([]);
    await api.call('POST', '/sync/push', { token: a.token, body: { ops: [doc({ id: 'segredo', data: { dono: 'A' }, updated_at: 99999 })] } });
    const pb = await api.call('GET', '/sync/pull?since=0', { token: b.token });
    expect(pb.json.docs).toEqual([expect.objectContaining({ id: 'segredo', data: { dono: 'B' } })]);
    // op_id repetido entre usuários não bloqueia o outro.
    const shared = doc({ id: 'x' });
    await api.call('POST', '/sync/push', { token: a.token, body: { ops: [shared] } });
    await api.call('POST', '/sync/push', { token: b.token, body: { ops: [{ ...shared, data: { de: 'B' } }] } });
    const pb2 = await api.call('GET', '/sync/pull?since=0', { token: b.token });
    expect(pb2.json.docs.find((d: any) => d.id === 'x')?.data).toEqual({ de: 'B' });
  });

  it('recusa só a op inválida e grava as outras do lote', async () => {
    const u = await newUser(api);
    const bad = doc({ collection: 'Bad Name' }), good = doc({ id: 'boa', data: { t: 'a\u0000b\ud83d' } });
    const r = await api.call('POST', '/sync/push', { token: u.token, body: { ops: [bad, good] } });
    expect(r.status).toBe(200);
    expect(r.json.applied).toEqual([good.op_id]);
    expect(r.json.refused).toMatchObject([{ op_id: bad.op_id }]);
    const p = await api.call('GET', '/sync/pull?since=0', { token: u.token });
    expect(p.json.docs).toMatchObject([{ id: 'boa', data: { t: 'ab' } }]);
  });
  it('corpo grande demais recebe 413; endereço malformado, 400', async () => {
    const u = await newUser(api);
    const r = await api.call('POST', '/sync/push', { token: u.token, body: { ops: [], x: 'a'.repeat(6 * 1024 * 1024) } });
    expect(r.status).toBe(413);
    for (const path of ['%E0%A4%A', 'a%00b']) expect((await api.call('GET', `/social/people/${path}`, { token: u.token })).status).toBe(400);
  });
});

describe('funções', () => {
  it('meal-vision sem chave → 503 e conta a cota; 6ª → 429', async () => {
    const u = await newUser(api);
    const body = { imageBase64: 'aGVsbG8=', mime: 'image/jpeg' };
    for (let i = 0; i < 5; i++) {
      const r = await api.call('POST', '/fn/meal-vision', { token: u.token, body });
      expect(r.status).toBe(503);
      expect(r.json).toMatchObject({ error: 'indisponivel', remainingToday: 4 - i });
    }
    const r6 = await api.call('POST', '/fn/meal-vision', { token: u.token, body });
    expect(r6.status).toBe(429);
    expect(r6.json.error).toBe('limite_diario');
  });

  it('push-key é público', async () => {
    expect((await api.call('GET', '/fn/push-key')).json).toEqual({ publicKey: 'BPUBLICA' });
  });

  it('send-push respeita settings.pushCap', async () => {
    const u = await newUser(api);
    await api.call('POST', '/sync/push', { token: u.token, body: { ops: [doc({ collection: 'settings', id: 's', data: { pushCap: 2 } })] } });
    const subscription = { endpoint: 'https://push.exemplo/abc', keys: { p256dh: 'p', auth: 'a' } };
    const r1 = await api.call('POST', '/fn/send-push', { token: u.token, body: { subscription, title: 'Oi', body: 'b' } });
    expect(r1.json).toEqual({ sent: true, remainingToday: 1 });
    const r2 = await api.call('POST', '/fn/send-push', { token: u.token, body: { title: 'Oi', body: 'b' } });
    expect(r2.json).toEqual({ sent: true, remainingToday: 0 });
    const r3 = await api.call('POST', '/fn/send-push', { token: u.token, body: { title: 'Oi', body: 'b' } });
    expect(r3.json).toEqual({ sent: false, remainingToday: 0 });
    expect(api.sent.filter((s) => s.endpoint === subscription.endpoint)).toHaveLength(2);
  });

  it('tokens de widget e sono: emite, usa, revoga; só o hash fica no banco', async () => {
    const u = await newUser(api);
    const w = await api.call('POST', '/fn/token-issue', { token: u.token, body: { scope: 'widget-now' } });
    expect(w.status).toBe(201);
    expect(w.json.url).toBe(`https://api.teste/fn/widget-now?t=${w.json.token}`);
    const stored = await api.pool.query('select token_hash from api_tokens where id = $1', [w.json.id]);
    expect(stored.rows[0].token_hash).not.toBe(w.json.token);
    expect(stored.rows[0].token_hash).toMatch(/^[0-9a-f]{64}$/);

    // Mesmo formato que o app salva: um plano por data, horários em minutos do dia.
    const day = new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10);
    await api.call('POST', '/sync/push', { token: u.token, body: { ops: [
      doc({ collection: 'blocks', id: day, data: { id: day, loadAdjusted: true, blocks: [
        { id: 'a', title: 'Já feito', start: 0, durationMin: 1440, status: 'feito' }, { id: 'b', title: 'Treino A', start: 0, durationMin: 1440, status: 'pendente' }] } }),
    ] } });
    const now = await api.call('GET', `/fn/widget-now?t=${w.json.token}`);
    expect(now.json).toEqual({ title: 'Treino A', start: `${day}T03:00:00.000Z`, readiness: null, loadNote: 'Versão mais leve' });

    const s = await api.call('POST', '/fn/token-issue', { token: u.token, body: { scope: 'sleep-intake' } });
    // token de escopo errado não serve
    expect((await api.call('GET', `/fn/widget-now?t=${s.json.token}`)).status).toBe(401);
    const si = await api.call('POST', `/fn/sleep-intake?t=${s.json.token}`, { body: { date: '2026-12-13', minutes: 432 } });
    expect(si.json).toEqual({ ok: true });
    const p = await api.call('GET', '/sync/pull?since=0', { token: u.token });
    expect(p.json.docs.find((d: any) => d.collection === 'sleep')).toMatchObject({ id: 'intake-2026-12-13', data: { date: '2026-12-13', minutes: 432 } });

    const other = await newUser(api);
    expect((await api.call('DELETE', `/fn/token-issue/${w.json.id}`, { token: other.token })).status).toBe(404);
    expect((await api.call('DELETE', `/fn/token-issue/${w.json.id}`, { token: u.token })).json).toEqual({ ok: true });
    expect((await api.call('GET', `/fn/widget-now?t=${w.json.token}`)).status).toBe(401);
  });
});

describe('conta', () => {
  it('conta nova sincroniza na hora, sem confirmar e-mail e sem receber mensagem', async () => {
    const u = await newUser(api);
    expect((await api.call('GET', '/sync/pull', { token: u.token })).status).toBe(200);
    // Apps já instalados param de sincronizar se isto vier falso.
    expect((await api.call('GET', '/auth/me', { token: u.token })).json.emailVerified).toBe(true);
    expect(api.mails.filter((m) => m.to === u.email)).toHaveLength(0);
    expect((await api.call('POST', '/auth/verify-email', { body: { token: 'x'.repeat(43) } })).status).toBe(404);
  });
  it('prefixo /v1 funciona e /config é público', async () => {
    const r = await api.call('GET', '/v1/config');
    expect(r.json).toMatchObject({ minAppVersion: '1.0.0' });
  });
  it('redefinir senha: resposta igual para e-mail inexistente; link de uso único; sessão antiga cai', async () => {
    const u = await newUser(api);
    const none = await api.call('POST', '/auth/forgot', { body: { email: 'ninguem@teste.com' } });
    expect(none).toEqual({ status: 200, json: { sent: true } });
    expect((await api.call('POST', '/auth/forgot', { body: { email: u.email } })).json).toEqual({ sent: true });
    const t = tokenFromMail(api, u.email);
    await new Promise((r) => setTimeout(r, 1100));
    const r = await api.call('POST', '/auth/reset', { body: { token: t, password: 'nova-senha-77' } });
    expect(r.status).toBe(200);
    expect((await api.call('GET', '/sync/pull', { token: u.token })).status).toBe(401);
    expect((await api.call('GET', '/sync/pull', { token: r.json.token })).status).toBe(200);
    expect((await api.call('POST', '/auth/reset', { body: { token: t, password: 'outra-senha-88' } })).json.error).toBe('link_expirado');
    expect((await api.call('POST', '/auth/login', { body: { email: u.email, password: 'nova-senha-77' } })).status).toBe(200);
  });
  it('trocar senha exige a atual', async () => {
    const u = await newUser(api);
    expect((await api.call('POST', '/auth/change-password', { token: u.token, body: { current: 'errada-000', password: 'nova-senha-1x' } })).status).toBe(401);
    const r = await api.call('POST', '/auth/change-password', { token: u.token, body: { current: 'senha-forte-1', password: 'nova-senha-1x' } });
    expect(r.status).toBe(200);
    expect((await api.call('GET', '/auth/me', { token: r.json.token })).status).toBe(200);
  });
  it('exporta só os próprios dados e exclui a conta com senha', async () => {
    const a = await newUser(api);
    const b = await newUser(api);
    await api.call('POST', '/sync/push', { token: a.token, body: { ops: [doc({ id: 'exp-a', data: { kcal: 1 } })] } });
    await api.call('POST', '/sync/push', { token: b.token, body: { ops: [doc({ id: 'exp-b', data: { kcal: 2 } })] } });
    const e = await api.call('GET', '/account/export', { token: a.token });
    expect(e.json.account.email).toBe(a.email);
    expect(e.json.records.map((r: any) => r.id)).toEqual(['exp-a']);
    expect(e.json.csv).toContain('exp-a');
    expect((await api.call('POST', '/account/delete', { token: a.token, body: { password: 'errada-000' } })).status).toBe(401);
    expect((await api.call('POST', '/account/delete', { token: a.token, body: { password: 'senha-forte-1' } })).json).toEqual({ deleted: true });
    expect((await api.call('GET', '/auth/me', { token: a.token })).status).toBe(401);
    expect((await api.call('POST', '/auth/login', { body: { email: a.email, password: 'senha-forte-1' } })).status).toBe(401);
  });
  it('RLS: o papel da API não lê docs sem app.user_id', async () => {
    const u = await newUser(api);
    await api.call('POST', '/sync/push', { token: u.token, body: { ops: [doc({ id: 'rls-1' })] } });
    const r = await api.pool.query('select count(*)::int as n from docs');
    expect(r.rows[0].n).toBe(0);
  });
  it('assistente responde e conta a cota', async () => {
    const u = await newUser(api);
    const r = await api.call('POST', '/fn/assistant', { token: u.token, body: { message: 'como foi meu dia?', context: 'água 1,2 L' } });
    expect(r.status).toBe(200);
    expect(r.json.reply).toContain('como foi meu dia?');
    expect(r.json.remainingToday).toBe(39);
    expect((await api.call('POST', '/fn/assistant', { token: u.token, body: { message: '' } })).status).toBe(400);
  });
});
