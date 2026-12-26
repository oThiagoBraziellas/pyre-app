import type { SessionMetrics, SetLog } from './types';

/** Compêndio de 2024, código 02054: musculação com vários exercícios, 8 a 15 repetições. */
export const SESSION_MET = 3.5;

/**
 * Métricas da sessão a partir das séries feitas (done). Volume = Σ carga × reps (inteiro).
 * kcal = MET 3,5 × kg corporal × horas, arredondado a 10. Destaques = exercícios cuja maior
 * carga superou a anterior, do maior ganho para o menor.
 */
export function sessionMetrics(logs: SetLog[], plannedSets: number, durationSec: number, bodyKg: number, previousVolumeKg: number | null, previousTopByExercise: Record<string, number>): SessionMetrics {
  const done = logs.filter((l) => l.done);
  const volumeKg = Math.round(done.reduce((a, l) => a + l.weightKg * l.reps, 0));
  const tops = new Map<string, { name: string; top: number }>();
  for (const l of done) {
    const cur = tops.get(l.exerciseId);
    if (!cur || l.weightKg > cur.top) tops.set(l.exerciseId, { name: l.name, top: l.weightKg });
  }
  const highlights = [...tops.entries()]
    .filter(([id, v]) => previousTopByExercise[id] !== undefined && v.top > previousTopByExercise[id])
    .map(([id, v]) => ({ exerciseId: id, name: v.name, deltaKg: Math.round((v.top - previousTopByExercise[id]) * 10) / 10 }))
    .sort((a, b) => b.deltaKg - a.deltaKg || a.exerciseId.localeCompare(b.exerciseId));
  const kcalEst = Math.round((SESSION_MET * bodyKg * (Math.max(0, durationSec) / 3600)) / 10) * 10;
  return {
    durationSec, volumeKg, volumeDeltaKg: previousVolumeKg === null ? null : volumeKg - Math.round(previousVolumeKg),
    setsDone: done.length, setsPlanned: plannedSets, kcalEst, met: SESSION_MET, highlights,
  };
}
