import { create } from 'zustand';
import { COLLECTIONS, type CollectionName, type Collections } from './models';
import { loadAll, newId, writeDoc, getMeta, setMeta, wipe } from './db';

type Bag = { [K in CollectionName]: Record<string, Collections[K]> };

export interface Toast { id: string; text: string; undo?: () => void }

interface State {
  ready: boolean;
  onboarded: boolean;
  data: Bag;
  toast: Toast | null;
  auth: { token: string; email: string; userId: string; name?: string; refreshedAt?: number } | null;
  syncState: { at: number | null; pending: number; error: string | null };
  init: () => Promise<void>;
  put: <K extends CollectionName>(c: K, item: Collections[K] & { id: string }) => Promise<void>;
  remove: <K extends CollectionName>(c: K, id: string) => void;
  setOnboarded: (v: boolean) => void;
  showToast: (text: string, undo?: () => void) => void;
  hideToast: () => void;
  setAuth: (a: State['auth']) => void;
  signIn: (a: NonNullable<State['auth']>) => Promise<void>;
  reset: () => Promise<void>;
  setSync: (s: Partial<State['syncState']>) => void;
  hydrateRemote: (docs: { collection: string; id: string; data: unknown; deleted: boolean }[]) => void;
}

const emptyBag = () => Object.fromEntries(COLLECTIONS.map((c) => [c, {}])) as Bag;

export const useStore = create<State>((set, get) => ({
  ready: false,
  onboarded: false,
  data: emptyBag(),
  toast: null,
  auth: null,
  syncState: { at: null, pending: 0, error: null },

  init: async () => {
    try {
      const docs = await loadAll();
      const bag = emptyBag();
      for (const d of docs) {
        if ((COLLECTIONS as string[]).includes(d.collection)) (bag as Record<string, Record<string, unknown>>)[d.collection][d.id] = d.data;
      }
      const onboarded = (await getMeta('onboarded')) === '1';
      const authRaw = await getMeta('auth');
      const auth = authRaw ? JSON.parse(authRaw) : null;
      if (auth && !(await getMeta('owner'))) await setMeta('owner', auth.userId);
      set({ data: bag, onboarded, auth, ready: true });
    } catch (e) {
      console.warn('Falha ao abrir o banco local', e);
      set({ ready: true });
    }
  },

  put: (c, item) => {
    set((s) => ({ data: { ...s.data, [c]: { ...s.data[c], [item.id]: item } } }));
    return writeDoc(c, item.id, item);
  },
  remove: (c, id) => {
    set((s) => {
      const next = { ...s.data[c] };
      delete next[id];
      return { data: { ...s.data, [c]: next } };
    });
    void writeDoc(c, id, null, true);
  },
  setOnboarded: (v) => { set({ onboarded: v }); void setMeta('onboarded', v ? '1' : '0'); },
  showToast: (text, undo) => set({ toast: { id: newId(), text, undo } }),
  hideToast: () => set({ toast: null }),
  setAuth: (a) => { set({ auth: a }); void setMeta('auth', a ? JSON.stringify(a) : null); if (a) void setMeta('owner', a.userId); },
  // Os dados do aparelho têm dono. Outra conta começa limpa: nunca herda nem envia os registros de quem saiu.
  // Dados sem dono são de quem usou o app antes de a conta ser obrigatória e entram na conta dela.
  signIn: async (a) => {
    const owner = await getMeta('owner');
    if (owner && owner !== a.userId) await get().reset();
    get().setAuth(a);
  },
  reset: async () => {
    await wipe();
    set({ auth: null, onboarded: false, data: emptyBag(), syncState: { at: null, pending: 0, error: null } });
  },
  setSync: (p) => set((s) => ({ syncState: { ...s.syncState, ...p } })),
  hydrateRemote: (docs) => set((s) => {
    const bag = { ...s.data } as Record<string, Record<string, unknown>>;
    for (const d of docs) {
      if (!(COLLECTIONS as string[]).includes(d.collection)) continue;
      const col = { ...bag[d.collection] };
      if (d.deleted) delete col[d.id]; else col[d.id] = d.data;
      bag[d.collection] = col;
    }
    return { data: bag as Bag };
  }),
}));

// Seletores
export const useList = <K extends CollectionName>(c: K) => {
  const m = useStore((s) => s.data[c]);
  return Object.values(m) as Collections[K][];
};
export const useDoc = <K extends CollectionName>(c: K, id: string) => useStore((s) => s.data[c][id] as Collections[K] | undefined);
export const getState = () => useStore.getState();

// Grava e oferece desfazer: restaura o valor anterior (ou remove se não existia).
export function putWithUndo<K extends CollectionName>(c: K, item: Collections[K] & { id: string }, text: string) {
  const s = useStore.getState();
  const before = s.data[c][item.id] as (Collections[K] & { id: string }) | undefined;
  s.put(c, item);
  s.showToast(text, () => {
    if (before) useStore.getState().put(c, before);
    else useStore.getState().remove(c, item.id);
  });
}
