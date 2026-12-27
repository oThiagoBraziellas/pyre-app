// Corrida em andamento. O estado vive fora da tela: ela pode fechar e a gravação continua.
import { create } from 'zustand';
import { accepts, runMetrics, thin, type GpsPoint } from '@/engines/run';
import type { Run } from '@/state/models';
import { addRunPoints, clearRunPoints, getMeta, newId, readRunPoints, setMeta } from '@/state/db';
import { getState, saveAll } from '@/state/store';
import { todayISO } from '@/state/time';
import { startSource, stopSource } from './source';

interface Active { startedAt: number; goalKm: number | null; seg: number; pausedAt: number | null; pausedMs: number }
interface RunState { active: Active | null; points: GpsPoint[]; error: string | null; weak: boolean }
const KEY = 'run.active';

export const useRun = create<RunState>(() => ({ active: null, points: [], error: null, weak: false }));
const save = (active: Active | null) => { useRun.setState({ active }); return setMeta(KEY, active ? JSON.stringify(active) : null); };

export const activeSec = (a: Active, now: number) => Math.max(0, ((a.pausedAt ?? now) - a.startedAt - a.pausedMs) / 1000);

export async function onPoints(raw: Omit<GpsPoint, 'seg'>[]) {
  // Acordado em segundo plano pelo sistema: recupera a corrida antes de aceitar pontos.
  if (!useRun.getState().active) await load();
  const { active, points } = useRun.getState();
  if (!active || active.pausedAt) return;
  const added: GpsPoint[] = [];
  let last = points[points.length - 1];
  for (const r of raw) {
    const p = { ...r, seg: active.seg };
    if (accepts(last, p)) { added.push(p); last = p; }
  }
  const acc = raw[raw.length - 1]?.acc;
  useRun.setState({ weak: acc != null && acc > 30, error: null, ...(added.length && { points: [...points, ...added] }) });
  if (added.length) await addRunPoints(added);
}
const onError = (error: string) => useRun.setState({ error });

async function load() {
  const raw = await getMeta(KEY);
  if (!raw || useRun.getState().active) return;
  useRun.setState({ active: JSON.parse(raw), points: await readRunPoints<GpsPoint>() });
}

export async function startRun(goalKm: number | null) {
  if (useRun.getState().active) return true;
  useRun.setState({ error: null, points: [], weak: false });
  await clearRunPoints();
  await save({ startedAt: Date.now(), goalKm, seg: 0, pausedAt: null, pausedMs: 0 });
  const ok = await startSource(onPoints, onError);
  if (!ok) await save(null);
  return ok;
}

/** Depois de o app fechar no meio: volta pausada, para o buraco não virar linha reta nem tempo. */
export async function recoverRun() {
  await load();
  const { active, points } = useRun.getState();
  if (active && !active.pausedAt) {
    await save({ ...active, pausedAt: Math.max(active.startedAt + active.pausedMs, points[points.length - 1]?.t ?? 0) });
    await stopSource();
  }
}
export async function pauseRun() {
  const { active } = useRun.getState();
  if (!active || active.pausedAt) return;
  await save({ ...active, pausedAt: Date.now() });
  await stopSource();
}
export async function resumeRun() {
  const { active } = useRun.getState();
  if (!active?.pausedAt) return;
  useRun.setState({ error: null });
  if (!(await startSource(onPoints, onError))) return;
  await save({ ...active, seg: active.seg + 1, pausedMs: active.pausedMs + Date.now() - active.pausedAt, pausedAt: null });
}
export async function discardRun() {
  await stopSource(); await save(null); await clearRunPoints();
  useRun.setState({ points: [], error: null });
}
/** Sem GPS: a pessoa informa distância e tempo. Sem trajeto, subida nem parciais. */
export async function noteRun(distanceKm: number, minutes: number): Promise<string | null> {
  const endedAt = Date.now(); const sec = Math.round(minutes * 60);
  const run: Run = { id: `run-${newId()}`, date: todayISO(), startedAt: endedAt - sec * 1000, endedAt, goalKm: null, manual: true, points: [],
    metrics: { distanceM: Math.round(distanceKm * 1000), activeSec: sec, paceSec: Math.round(sec / distanceKm), climbM: 0, splits: [], kcal: Math.round((getState().data.profile.me?.weightKg ?? 70) * distanceKm) } };
  try { await saveAll([{ c: 'runs', item: run }]); return run.id; } catch { return null; }
}
/** Salva a corrida e só depois limpa os pontos temporários. */
export async function finishRun(): Promise<string | null> {
  const { active, points } = useRun.getState();
  if (!active) return null;
  const endedAt = active.pausedAt ?? Date.now();
  const kg = getState().data.profile.me?.weightKg ?? 70;
  const run: Run = {
    id: `run-${newId()}`, date: todayISO(new Date(active.startedAt)), startedAt: active.startedAt, endedAt, goalKm: active.goalKm,
    metrics: runMetrics(points, activeSec(active, endedAt), kg),
    points: thin(points).map((p) => ({ lat: +p.lat.toFixed(5), lon: +p.lon.toFixed(5), t: p.t, seg: p.seg, ...(p.alt != null && { alt: Math.round(p.alt) }) })),
  };
  // Só apaga os pontos depois de a corrida estar gravada.
  try { await saveAll([{ c: 'runs', item: run }]); }
  catch { useRun.setState({ error: 'Não deu para salvar. Confira o espaço livre e tente de novo. O trajeto continua aqui.' }); return null; }
  await discardRun();
  return run.id;
}
