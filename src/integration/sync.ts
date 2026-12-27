// Fila offline → nuvem. A UI nunca espera a rede: escreve no SQLite, e este módulo envia quando der.
import { ackOps, applyRemote, countPending, getMeta, pendingOps, setMeta } from '@/state/db';
import { getState } from '@/state/store';
import { api, apiConfigured, ApiError, auth } from './api';

let running = false;
let backoffMs = 5000;
let timer: ReturnType<typeof setTimeout> | null = null;

/** Sessão recusada: pede login de novo sem tocar nos registros do aparelho. */
function expired() {
  const s = getState();
  s.setAuth(null);
  s.showToast('Sua sessão venceu. Entre de novo: seus registros continuam neste aparelho.');
}

export async function syncNow(): Promise<{ ok: boolean; message: string }> {
  const s = getState();
  if (!apiConfigured()) return { ok: false, message: 'Servidor não configurado. Dados só no aparelho.' };
  if (!s.auth) return { ok: false, message: 'Entre na conta para sincronizar.' };
  if (running) return { ok: false, message: 'Sincronização em andamento. Aguarde e tente novamente.' };
  running = true;
  const changed = () => getState().auth !== s.auth;
  const interrupted = { ok: false, message: 'Sessão alterada. Sincronização interrompida.' };
  try {
    for (;;) {
      const pending = await pendingOps(200);
      if (changed()) return interrupted;
      // A API exige um objeto também para exclusões já enfileiradas como null.
      const ops = pending.map(op => op.deleted ? { ...op, data: {} } : op);
      if (!ops.length) break;
      const res = await api<{ applied: string[] }>('/sync/push', { body: { ops } });
      if (changed()) return interrupted;
      await ackOps(res.applied);
      if (res.applied.length < ops.length) break;
    }
    let since = Number((await getMeta('last_pull')) ?? 0);
    for (;;) {
      if (changed()) return interrupted;
      const pull = await api<{ docs: { collection: string; id: string; data: unknown; updated_at: number; deleted: boolean }[]; now: number; more?: boolean }>(`/sync/pull?since=${since}`);
      if (changed()) return interrupted;
      if (pull.docs.length) {
        const applied = await applyRemote(pull.docs);
        if (changed()) return interrupted;
        if (applied.length) s.hydrateRemote(applied);
      }
      await setMeta('last_pull', String(pull.now));
      // Histórico grande vem em páginas. Cursor parado encerra para não repetir a mesma página.
      if (!pull.more || pull.now <= since) break;
      since = pull.now;
    }
    const pending = await countPending();
    if (changed()) return interrupted;
    s.setSync({ at: Date.now(), pending, error: null, offline: false });
    backoffMs = 5000;
    return { ok: true, message: 'Sincronizado agora.' };
  } catch (e) {
    const msg = e instanceof ApiError ? e.message : 'Falha ao sincronizar.';
    const pending = await countPending();
    if (changed()) return interrupted;
    s.setSync({ pending, error: msg, offline: e instanceof ApiError && e.code === 'rede' });
    // Só encerra a sessão se o token recusado ainda for o atual (trocar a senha emite um novo).
    const now = getState().auth;
    if (e instanceof ApiError && e.status === 401 && now === s.auth) expired();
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
/** Renova a sessão de 30 dias quando passa de uma semana. */
export async function refreshSession() {
  const s = getState();
  const a = s.auth;
  if (!apiConfigured() || !a) return;
  try {
    if (Date.now() - (a.refreshedAt ?? 0) <= WEEK) return;
    const { token } = await auth.refresh();
    if (getState().auth === a) s.setAuth({ ...a, token, refreshedAt: Date.now() });
  } catch (e) {
    if (e instanceof ApiError && e.status === 401 && getState().auth === a) expired();
  }
}

/** Uma expiração durante o envio ainda permite sair. Outra sessão nunca herda a confirmação. */
export async function prepareLogout(session: ReturnType<typeof getState>['auth']) {
  if (session) await syncNow();
  const pending = await countPending();
  const current = getState().auth;
  if (current && current !== session) return 'cancel';
  return !session || pending ? 'confirm' : 'clear';
}
