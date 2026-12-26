import { useCallback, useEffect, useRef, useState } from 'react';
import { create } from 'zustand';
import { ApiError } from '@/integration/api';
import { social, type SocialProfile } from '@/integration/social';
import { useStore } from '@/state/store';

/** Id no formato que o servidor espera; repetir o envio com o mesmo id não duplica. */
export const uuid = () => globalThis.crypto?.randomUUID?.() ?? 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = Math.floor(Math.random() * 16); return (c === 'x' ? r : (r & 3) | 8).toString(16); });
export const why = (e: unknown) => e instanceof ApiError && e.code === 'rede' ? 'Sem conexão. Esta parte precisa de internet.' : e instanceof Error ? e.message : 'Algo deu errado. Tente de novo.';

interface Social { userId: string | null; status: 'carregando' | 'fora' | 'dentro' | 'erro'; error: string; me: SocialProfile | null; moderator: boolean; suspendedUntil: number | null; unread: { messages: number; notices: number; reports?: number }; /** muda quando algo é publicado ou apagado */ version: number; load: () => Promise<void>; setMe: (me: SocialProfile | null) => void; bump: () => void }
const none = { messages: 0, notices: 0 };
let changes = 0; // criar ou apagar o perfil invalida consultas que já estavam a caminho
export const useSocial = create<Social>((set, get) => ({
  userId: null, status: 'carregando', error: '', me: null, moderator: false, suspendedUntil: null, unread: none, version: 0,
  load: async () => {
    const userId = useStore.getState().auth?.userId ?? null;
    if (userId !== get().userId) set({ userId, status: 'carregando', me: null, moderator: false, suspendedUntil: null, unread: none });
    if (!userId) return;
    const turn = changes;
    try {
      const r = await social.me();
      if (useStore.getState().auth?.userId === userId && turn === changes) set({ me: r.profile, moderator: !!r.moderator, suspendedUntil: r.suspendedUntil ?? null, unread: r.unread, status: r.profile ? 'dentro' : 'fora' });
    } catch (e) {
      // Uma falha de rede no meio do uso não tira a pessoa da tela.
      if (useStore.getState().auth?.userId === userId && get().status !== 'dentro') set({ status: 'erro', error: why(e) });
    }
  },
  setMe: (me) => { changes++; set({ me, status: me ? 'dentro' : 'fora', ...(me ? null : { unread: none }) }); },
  bump: () => set((s) => ({ version: s.version + 1 })),
}));

/** Busca simples: dado, erro e recarregar. Resposta velha nunca substitui a nova. */
export function useRemote<T>(load: () => Promise<T>, key: string, on = true) {
  const [state, setState] = useState<{ key: string; data?: T; error?: string }>({ key });
  const turn = useRef(0); const fn = useRef(load);
  useEffect(() => { fn.current = load; });
  const reload = useCallback(async () => {
    const mine = ++turn.current;
    try { const data = await fn.current(); if (mine === turn.current) setState({ key, data }); }
    catch (e) { if (mine === turn.current) setState((s) => ({ key, data: s.key === key ? s.data : undefined, error: why(e) })); }
  }, [key]);
  useEffect(() => { if (on) void reload(); return () => { turn.current++; }; }, [reload, on]);
  const current = state.key === key;
  return { data: current ? state.data : undefined, error: current ? state.error : undefined, reload, set: (data: T) => setState((s) => s.key === key ? { key, data } : s) };
}

/** Lista paginada do servidor. */
export function usePages<T extends { id: string }>(load: (before?: string | null) => Promise<{ items: T[]; next: string | null }>, key: string, on = true) {
  const first = useRemote(() => load(), key, on);
  const [busy, setBusy] = useState(false);
  const { data, set } = first;
  const more = async () => {
    if (!data?.next || busy) return;
    setBusy(true);
    try { const r = await load(data.next); set({ items: [...data.items, ...r.items.filter((x) => !data.items.some((y) => y.id === x.id))], next: r.next }); }
    catch (e) { useStore.getState().showToast(why(e)); }
    finally { setBusy(false); }
  };
  return { ...first, items: data?.items, more: data?.next ? more : undefined, busy, edit: (f: (items: T[]) => T[]) => { if (data) set({ ...data, items: f(data.items) }); } };
}
