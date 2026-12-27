import { create } from 'zustand';
import { COLLECTIONS, type CollectionName, type Collections } from './models';
import { loadAll, countPending, newId, writeDoc, writeDocs, getMeta, setMeta, wipe } from './db';

type Bag = { [K in CollectionName]: Record<string, Collections[K]> };

export interface Toast { id: string; text: string; undo?: () => void }

interface State {
  ready: boolean;
  onboarded: boolean;
  data: Bag;
  toast: Toast | null;
  auth: { token: string; email: string; userId: string; name?: string; refreshedAt?: number } | null;
  syncState: { at: number | null; pending: number; error: string | null; /** falta internet, não é falha do serviço */ offline?: boolean };
  init: () => Promise<void>;
  put: <K extends CollectionName>(c: K, item: Collections[K] & { id: string }) => Promise<void>;
  remove: <K extends CollectionName>(c: K, id: string) => void;
  setOnboarded: (v: boolean) => void;
  showToast: (text: string, undo?: () => void) => void;
  hideToast: () => void;
  setAuth: (a: State['auth']) => void;
  signIn: (a: NonNullable<State['auth']>) => Promise<void>;
  reset: () => Promise<void>;
  /** Apaga a cópia deste aparelho e mantém a sessão. Quem chama garante que tudo já foi enviado. */
  clearLocal: () => Promise<void>;
  setSync: (s: Partial<State['syncState']>) => void;
  hydrateRemote: (docs: { collection: string; id: string; data: unknown; deleted: boolean }[]) => void;
}

const NOT_SAVED = 'Não deu para salvar neste aparelho. Confira o espaço livre e tente de novo.';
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
      const owner = await getMeta('owner');
      if (auth && !owner) await setMeta('owner', auth.userId);
      const session = owner && auth?.userId !== owner ? null : auth;
      set({ data: bag, onboarded: !!(session && onboarded && bag.profile.me && bag.settings.main), auth:session, ready: true });
    } catch (e) {
      console.warn('Falha ao abrir o banco local', e);
      set({ ready: true });
    }
  },

  put: (c, item) => {
    set((s) => ({ data: { ...s.data, [c]: { ...s.data[c], [item.id]: item } } }));
    // O registro continua na tela: perder o que a pessoa acabou de anotar seria pior que avisar.
    return writeDoc(c, item.id, item).catch(() => get().showToast(NOT_SAVED));
  },
  remove: (c, id) => {
    set((s) => {
      const next = { ...s.data[c] };
      delete next[id];
      return { data: { ...s.data, [c]: next } };
    });
    void writeDoc(c, id, null, true).catch(() => get().showToast(NOT_SAVED));
  },
  setOnboarded: (v) => { set({ onboarded: v }); void setMeta('onboarded', v ? '1' : '0'); },
  showToast: (text, undo) => set({ toast: { id: newId(), text, undo } }),
  hideToast: () => set({ toast: null }),
  setAuth: (a) => { set({ auth: a }); void setMeta('auth', a ? JSON.stringify(a) : null); if (a) void setMeta('owner', a.userId); },
  // Os dados do aparelho têm dono. Outra conta começa limpa: nunca herda nem envia os registros de quem saiu.
  signIn: async (a) => {
    const owner = await getMeta('owner');
    if (owner !== a.userId) {
      if (await countPending()) throw new Error('Há registros locais pendentes. Entre na conta anterior para sincronizar antes de trocar.');
      if (owner) await get().reset();
      else if ((await loadAll()).length) throw new Error('Há dados locais sem conta identificada. A sincronização foi interrompida.');
    }
    await setMeta('owner', a.userId);
    await setMeta('auth', JSON.stringify(a));
    set({auth:a,toast:null});
  },
  reset: async () => {
    await wipe();
    set({ auth: null, onboarded: false, data: emptyBag(), syncState: { at: null, pending: 0, error: null } });
  },
  clearLocal: async () => {
    const { auth } = get();
    await wipe();
    set({ data: emptyBag(), syncState: { at: null, pending: 0, error: null } });
    get().setAuth(auth); get().setOnboarded(true);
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
    const now = useStore.getState();
    // Desfazer não apaga uma edição feita depois.
    if (now.data[c][item.id] !== item) return now.showToast('Este registro já mudou. Nada foi desfeito.');
    if (before) now.put(c, before);
    else now.remove(c, item.id);
  });
}

export type Doc = { [K in CollectionName]: { c: K; item: Collections[K] & { id: string } } }[CollectionName];
type Drop = { c: CollectionName; id: string; drop: true };
const idOf = (d: Doc | Drop) => 'drop' in d ? d.id : d.item.id;
const valueOf = (d: Doc | Drop) => 'drop' in d ? undefined : d.item;
/** Grava um conjunto de mudanças por inteiro. Se falhar, a tela volta ao que está salvo e o erro sobe para o formulário. */
export async function saveAll(docs: (Doc | Drop)[]) {
  const set = (list: { c: CollectionName; id: string; value: unknown }[]) => useStore.setState((s) => {
    const data = { ...s.data } as Record<string, Record<string, unknown>>;
    for (const { c, id, value } of list) { data[c] = { ...data[c], [id]: value }; if (value === undefined) delete data[c][id]; }
    return { data: data as Bag };
  });
  const { data, auth } = useStore.getState();
  const before = docs.map((d) => ({ c: d.c, id: idOf(d), value: data[d.c][idOf(d)] as unknown }));
  set(docs.map((d) => ({ c: d.c, id: idOf(d), value: valueOf(d) })));
  try { await writeDocs(docs.map((d) => ({ collection: d.c, id: idOf(d), data: valueOf(d) ?? null, deleted: 'drop' in d }))); }
  catch (e) {
    const now = useStore.getState();
    if (now.auth?.userId === auth?.userId) set(before.filter((b, i) => now.data[b.c][b.id] === valueOf(docs[i])));
    throw e;
  }
}

/** Aplica junto e oferece desfazer. Uma edição feita depois nunca é sobrescrita. */
export async function applyWithUndo(docs: (Doc | Drop)[], text: string): Promise<boolean> {
  const { data } = useStore.getState();
  const back = docs.map((d) => { const old = data[d.c][idOf(d)]; return (old ? { c: d.c, item: old } : { c: d.c, id: idOf(d), drop: true }) as Doc | Drop; });
  const toast = useStore.getState().showToast;
  try { await saveAll(docs); } catch { toast(NOT_SAVED); return false; }
  toast(text, () => {
    const now = useStore.getState().data;
    if (docs.some((d) => now[d.c][idOf(d)] !== valueOf(d))) return toast('O plano mudou depois do ajuste. Nada foi desfeito.');
    void saveAll(back).catch(() => toast(NOT_SAVED));
  });
  return true;
}
