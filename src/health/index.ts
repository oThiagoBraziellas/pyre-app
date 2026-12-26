// Liga o app à central de saúde do aparelho. O que é importado fica só aqui: nunca entra na fila de sincronização.
import { AppState } from 'react-native';
import { create } from 'zustand';
import { changed, nightsFrom, readFrom, weightsFrom, workoutsToSend } from '@/engines/health';
import { applyRemote, getMeta, setMeta } from '@/state/db';
import { getState } from '@/state/store';
import * as source from './source';

interface Link {
  connectedAt: number; lastSync: number | null; error: string | null; missing: string[];
  steps: { date: string; count: number }[]; restingBpm: number | null; sent: string[];
}
interface HealthState { status: 'ok' | 'falta' | 'nao' | null; link: Link | null; denied: boolean; busy: boolean; error: string | null }

const KEY = 'health';
const EVERY = 15 * 60000;
export const PREFIX = 'saude-';
export const hub = source.hub;
export const useHealth = create<HealthState>(() => ({ status: null, link: null, denied: false, busy: false, error: null }));
const set = useHealth.setState;

// Uma operação por vez: desconectar no meio de uma leitura não deixa dado importado para trás.
let tail: Promise<unknown> = Promise.resolve();
function lane(fn: () => Promise<void>) {
  const run = tail.then(fn);
  tail = run.catch(() => {});
  return run;
}
const load = async () => { const raw = await getMeta(KEY); return raw ? (JSON.parse(raw) as Link) : null; };

/** Verdadeiro quando os dados do aparelho foram apagados ou trocaram de dono durante a operação. */
function wipeWatch() {
  const user = getState().auth?.userId;
  return () => { const s = getState(); return !s.onboarded || (!!user && !!s.auth && s.auth.userId !== user); };
}

const erase = (collection: string, ids: string[]) => applyRemote(ids.map((id) => ({ collection, id, data: null, updated_at: Date.now() + 1, deleted: true })));

async function keep(collection: 'sleep' | 'weight', items: { id: string }[], wiped: () => boolean) {
  const docs = changed(getState().data[collection] as Record<string, { id: string }>, items)
    .map((data) => ({ collection, id: data.id, data, updated_at: Date.now(), deleted: false }));
  if (!docs.length || wiped()) return;
  const applied = await applyRemote(docs);
  if (wiped()) await erase(collection, docs.map((d) => d.id));
  else getState().hydrateRemote(applied);
}
async function save(link: Link, wiped: () => boolean) {
  if (wiped()) return;
  await setMeta(KEY, JSON.stringify(link));
  if (wiped()) { await setMeta(KEY, null); set({ link: null }); } else set({ link });
}

let lastTry = 0;
async function run(force: boolean) {
  const wiped = wipeWatch();
  let link: Link | null = null;
  try {
    link = await load();
    set({ link });
    const status = await source.status();
    set({ status });
    if (!link || status !== 'ok') return;
    if (!force && Date.now() - Math.max(link.lastSync ?? 0, lastTry) < EVERY) return;
    lastTry = Date.now();
    set({ busy: true, error: null });
    const missing = await source.missing();
    if (missing.all) return await save({ ...link, missing: missing.list, error: `O PYRE está sem permissão no ${hub}.` }, wiped);
    const data = await source.read(readFrom(lastTry), lastTry);
    await keep('sleep', nightsFrom(data.sleep).map((n) => ({ id: PREFIX + n.date, ...n })), wiped);
    await keep('weight', weightsFrom(data.weight).map((w) => ({ id: PREFIX + w.date, ...w })), wiped);
    link = {
      ...link, lastSync: Date.now(), error: null, missing: missing.list, restingBpm: data.restingBpm,
      steps: data.steps.filter((s) => s.count > 0).sort((a, b) => a.date.localeCompare(b.date)).slice(-14),
    };
    await save(link, wiped);
    const { sessions, runs } = getState().data;
    const due = missing.list.includes('treinos') || wiped() ? [] : workoutsToSend(Object.values(sessions), Object.values(runs), link.connectedAt, link.sent);
    if (!due.length) return;
    try { await source.write(due); link = { ...link, sent: [...link.sent, ...due.map((w) => w.id)] }; }
    catch { link = { ...link, error: `Não consegui gravar seus treinos no ${hub}. Vou tentar de novo.` }; }
    await save(link, wiped);
  } catch {
    const error = `Não consegui ler o ${hub} agora. Tente de novo.`;
    if (link) await save({ ...link, error }, wiped).catch(() => {}); else set({ error });
  } finally { set({ busy: false }); }
}

let running: Promise<void> | null = null;
/** Lê e grava na central de saúde, no máximo a cada 15 min. `force` ignora a espera. Nunca rejeita. */
export function syncHealth(force = false): Promise<void> {
  if (!hub || !getState().onboarded) return Promise.resolve();
  return running ??= lane(() => run(force)).finally(() => { running = null; });
}

/** Pede as permissões e faz a primeira leitura. Falso quando não deu para conectar. */
export async function connectHealth(): Promise<boolean> {
  if (!hub) return false;
  const wiped = wipeWatch();
  set({ error: null, denied: false });
  try {
    const status = await source.status();
    set({ status });
    if (status !== 'ok') return false;
    if (!(await source.connect())) { set({ denied: true }); return false; }
    await lane(async () => {
      if (!(await load())) await save({ connectedAt: Date.now(), lastSync: null, error: null, missing: [], steps: [], restingBpm: null, sent: [] }, wiped);
      await run(true);
    });
    return !!useHealth.getState().link;
  } catch { set({ error: `Não consegui abrir o ${hub}. Tente de novo.` }); return false; }
}

/** Para de ler e gravar. Com `removeImported`, apaga também o sono e o peso que vieram de lá. */
export async function disconnectHealth(removeImported: boolean): Promise<boolean> {
  try {
    await lane(async () => {
      if (removeImported) for (const c of ['sleep', 'weight'] as const) {
        const ids = Object.keys(getState().data[c]).filter((id) => id.startsWith(PREFIX));
        if (ids.length) getState().hydrateRemote(await erase(c, ids));
      }
      await setMeta(KEY, null);
      set({ link: null, error: null, denied: false });
    });
    return true;
  } catch { set({ error: 'Não consegui desconectar. Tente de novo.' }); return false; }
}

export async function manageHealth() {
  try { await source.manage(); } catch { set({ error: `Não consegui abrir o ${hub}. Abra pelo próprio celular.` }); }
}

/** Ao abrir o app e ao voltar para ele. Devolve como parar. */
export function startHealthSync() {
  if (!hub) return () => {};
  void syncHealth();
  const sub = AppState.addEventListener('change', (s) => { if (s === 'active') void syncHealth(); });
  return () => sub.remove();
}
