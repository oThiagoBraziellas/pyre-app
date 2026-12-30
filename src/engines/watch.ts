// Contrato entre o celular e o relógio. O celular manda no estado; o relógio só devolve eventos.
import { afterSet } from './superset';
import type { SetLog } from './types';
import { changeRest, restLeft, type RestClock } from './workoutClock';

type SetRow = SetLog & { setIndex: number; restSec: number; pair?: string };
export interface WatchSession {
  id: string; title?: string; startedAt: number; endedAt: number | null;
  sets: SetRow[]; rest?: RestClock; current?: string; pausedAt?: number;
}

export interface WatchStep {
  exerciseId: string; setIndex: number; nome: string; serie: number; series: number;
  /** 0 é peso do corpo */ kg: number; reps: number; /** vazio são repetições */ unidade: string;
  /** segundos de descanso depois desta série; 0 vai direto para a próxima */ descanso: number;
}
export interface WatchState {
  /** ids já aplicados: o relógio pode esquecer esses eventos */
  feitos: string[];
  hoje: string | null;
  sessao: null | {
    id: string; titulo: string; pausada: boolean; feitas: number; total: number;
    /** `parado`: segundos que faltam quando o descanso está pausado no celular */
    descanso: { total: number; fim: number; parado?: number } | null;
    fila: WatchStep[];
  };
}
export type WatchEvent = { id: string; sessionId: string; at: number } & (
  | { tipo: 'serie'; exerciseId: string; setIndex: number }
  | { tipo: 'pular' }
  | { tipo: 'descanso'; segundos: 15 | -15 }
);

/** Marca ou desmarca uma série: a mesma regra no toque do celular e no do relógio. */
export function toggleSet<R extends SetRow>(sets: R[], row: R, current: string, at: number) {
  const after = row.done ? { current, rest: false } : afterSet(sets, row);
  return {
    current: after.current, seenAt: at,
    sets: sets.map((r) => (r === row ? { ...r, done: !r.done } : r)),
    rest: after.rest && row.restSec ? { total: row.restSec, deadline: at + row.restSec * 1000 } : undefined,
  };
}

function nextRow(sets: SetRow[], current?: string) {
  const ids = [...new Set(sets.map((r) => r.exerciseId))];
  const from = Math.max(0, ids.indexOf(current ?? ''));
  for (const id of [...ids.slice(from), ...ids.slice(0, from)]) {
    const row = sets.find((r) => r.exerciseId === id && !r.done);
    if (row) return row;
  }
}

/** Séries que faltam na ordem certa, para o relógio seguir sozinho sem conhecer a regra. */
function queue(session: WatchSession, unitOf: (name: string) => string | undefined): WatchStep[] {
  const out: WatchStep[] = [];
  let { sets, current } = session;
  for (let row = nextRow(sets, current); row; row = nextRow(sets, current)) {
    const { exerciseId, setIndex, name } = row;
    const mine = sets.filter((r) => r.exerciseId === exerciseId);
    const next = toggleSet(sets, row, exerciseId, 0);
    out.push({
      exerciseId, setIndex, nome: name, serie: mine.indexOf(row) + 1, series: mine.length,
      kg: row.weightKg, reps: row.reps, unidade: unitOf(name) ?? '', descanso: next.rest?.total ?? 0,
    });
    ({ sets, current } = next);
  }
  return out;
}

export function watchState(
  session: WatchSession | undefined, hoje: string | null, feitos: string[], now: number, unitOf: (name: string) => string | undefined,
): WatchState {
  if (!session) return { feitos, hoje, sessao: null };
  const { rest } = session;
  const left = rest ? restLeft(rest, now) : 0;
  return {
    feitos, hoje,
    sessao: {
      id: session.id, titulo: session.title ?? 'Treino', pausada: !!session.pausedAt,
      feitas: session.sets.filter((r) => r.done).length, total: session.sets.length,
      descanso: rest && left ? { total: rest.total, fim: rest.deadline, ...(rest.pausedAt ? { parado: left } : {}) } : null,
      fila: queue(session, unitOf),
    },
  };
}

const text = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 200;

/** Confere o que veio do relógio. `null` é lixo e não deve ser aplicado. */
export function parseWatchEvent(raw: string): WatchEvent | null {
  let e: Record<string, unknown>;
  try { e = JSON.parse(raw); } catch { return null; }
  if (!e || typeof e !== 'object' || !text(e.id) || !text(e.sessionId) || !Number.isSafeInteger(e.at) || (e.at as number) <= 0) return null;
  const base = { id: e.id, sessionId: e.sessionId, at: e.at as number };
  if (e.tipo === 'serie' && text(e.exerciseId) && Number.isSafeInteger(e.setIndex)) return { ...base, tipo: 'serie', exerciseId: e.exerciseId, setIndex: e.setIndex as number };
  if (e.tipo === 'pular') return { ...base, tipo: 'pular' };
  if (e.tipo === 'descanso' && (e.segundos === 15 || e.segundos === -15)) return { ...base, tipo: 'descanso', segundos: e.segundos };
  return null;
}

const SKEW_MS = 5000;

/** Devolve a sessão com o evento aplicado, ou a mesma sessão quando ele não muda nada. */
export function applyWatchEvent<S extends WatchSession>(session: S, event: WatchEvent, now: number): S {
  if (session.endedAt || session.id !== event.sessionId) return session;
  // Relógio adiantado não pode esticar o descanso.
  const at = Math.min(event.at, now);
  if (event.tipo === 'serie') {
    const row = session.sets.find((r) => r.exerciseId === event.exerciseId && r.setIndex === event.setIndex);
    return !row || row.done ? session : { ...session, ...toggleSet(session.sets, row, row.exerciseId, at) };
  }
  const { rest } = session;
  // Um "pular" atrasado não pode derrubar um descanso que começou depois dele.
  if (!rest || !restLeft(rest, at) || rest.deadline - rest.total * 1000 > at + SKEW_MS) return session;
  return { ...session, rest: event.tipo === 'pular' ? undefined : changeRest(rest, event.segundos, at) };
}
