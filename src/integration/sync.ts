// Fila offline → nuvem. A UI nunca espera a rede: escreve no SQLite, e este módulo envia quando der.
import { ackOps, applyRemote, countPending, getMeta, pendingOps, setMeta } from '@/state/db';
import { getState } from '@/state/store';
import { api, apiConfigured, ApiError, auth } from './api';

let running = false;
let backoffMs = 5000;
let timer: ReturnType<typeof setTimeout> | null = null;

export async function syncNow(): Promise<{ ok: boolean; message: string }> {
  const s = getState();
  if (!apiConfigured()) return { ok: false, message: 'Servidor não configurado. Dados só no aparelho.' };
  if (!s.auth) return { ok: false, message: 'Entre na conta para sincronizar.' };
  if (s.auth.emailVerified === false) return { ok: false, message: 'Confirme seu e-mail para sincronizar.' };
  if (running) return { ok: true, message: 'Sincronizando.' };
  running = true;
  const usedToken = s.auth.token;
  try {
    for (;;) {
      const ops = await pendingOps(200);
      if (!ops.length) break;
      const res = await api<{ applied: string[] }>('/sync/push', { body: { ops } });
      await ackOps(res.applied);
      if (res.applied.length < ops.length) break;
    }
    const since = Number((await getMeta('last_pull')) ?? 0);
    const pull = await api<{ docs: { collection: string; id: string; data: unknown; updated_at: number; deleted: boolean }[]; now: number }>(`/sync/pull?since=${since}`);
    if (pull.docs.length) {
      await applyRemote(pull.docs);
      s.hydrateRemote(pull.docs);
    }
    await setMeta('last_pull', String(pull.now));
    s.setSync({ at: Date.now(), pending: await countPending(), error: null });
    backoffMs = 5000;
    return { ok: true, message: 'Sincronizado agora.' };
  } catch (e) {
    const msg = e instanceof ApiError ? e.message : 'Falha ao sincronizar.';
    s.setSync({ pending: await countPending(), error: msg });
    // Só encerra a sessão se o token recusado ainda for o atual (trocar a senha emite um novo).
    const now = getState().auth;
    if (e instanceof ApiError && e.status === 401 && now?.token === usedToken) s.setAuth(null);
    if (e instanceof ApiError && e.code === 'email_nao_verificado' && now) s.setAuth({ ...now, emailVerified: false });
    backoffMs = Math.min(backoffMs * 2, 5 * 60000);
    return { ok: false, message: msg };
  } finally {
    running = false;
  }
}

// Agenda tentativas periódicas com backoff exponencial.
export function startSyncLoop() {
  const tick = async () => {
    await syncNow();
    timer = setTimeout(tick, backoffMs === 5000 ? 60000 : backoffMs);
  };
  if (!timer) timer = setTimeout(tick, 2000);
}
export async function refreshPending() {
  getState().setSync({ pending: await countPending() });
}

const WEEK = 7 * 24 * 3600 * 1000;
/** Renova a sessão de 30 dias quando passa de uma semana e confere se o e-mail já foi confirmado. */
export async function refreshSession() {
  const s = getState();
  const a = s.auth;
  if (!apiConfigured() || !a) return;
  try {
    const me = await auth.me();
    let token = a.token;
    let refreshedAt = a.refreshedAt ?? 0;
    if (Date.now() - refreshedAt > WEEK) { token = (await auth.refresh()).token; refreshedAt = Date.now(); }
    const cur = getState().auth;
    if (cur?.userId === a.userId) s.setAuth({ ...cur, token, refreshedAt, emailVerified: me.emailVerified });
  } catch (e) {
    if (e instanceof ApiError && e.status === 401 && getState().auth?.token === a.token) s.setAuth(null);
  }
}
