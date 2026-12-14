/**
 * Ajuste de carga pela prontidão (imutável):
 * - normal ou descanso: ficha sem mudança (descanso é decidido na tela, não aqui).
 * - reduzir 15%: compostos perdem a última série (mínimo 1).
 * - reduzir 30%: todos perdem a última série (mínimo 1) e compostos têm −10% de carga,
 *   arredondada a 0,5 kg. A mudança de carga é reportada pela maior carga do exercício.
 * estMin é escalado pela proporção de séries restantes.
 */
import type { LoadAdjustResult, LoadChange, PlanExercise, Readiness, WorkoutTemplate } from './types';

const r05 = (n: number) => Math.round(n * 2) / 2;

export function adjustLoad(t: WorkoutTemplate, r: Readiness): LoadAdjustResult {
  if (r.level !== 'reduzir' || r.volumeCutPct <= 0) return { template: t, changes: [] };
  const heavy = r.volumeCutPct >= 30;
  const changes: LoadChange[] = [];
  let before = 0, after = 0;
  const exercises: PlanExercise[] = t.exercises.map((ex) => {
    before += ex.sets.length;
    let sets = ex.sets.map((s) => ({ ...s }));
    if ((ex.compound || heavy) && sets.length > 1) {
      changes.push({ exerciseId: ex.id, name: ex.name, field: 'sets', before: sets.length, after: sets.length - 1 });
      sets = sets.slice(0, -1);
    }
    if (heavy && ex.compound) {
      const top = Math.max(...sets.map((s) => s.weightKg ?? 0));
      sets = sets.map((s) => (s.weightKg === null ? s : { ...s, weightKg: r05(s.weightKg * 0.9) }));
      if (top > 0) changes.push({ exerciseId: ex.id, name: ex.name, field: 'weightKg', before: top, after: r05(top * 0.9) });
    }
    after += sets.length;
    return { ...ex, sets };
  });
  const estMin = before > 0 ? Math.round((t.estMin * after) / before) : t.estMin;
  return { template: { ...t, exercises, estMin }, changes };
}
