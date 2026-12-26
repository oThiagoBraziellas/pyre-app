/**
 * Versões do treino de hoje, sem mexer na ficha original:
 * - leve 15: compostos perdem a última série (mínimo 1).
 * - leve 30: todos perdem a última série (mínimo 1) e compostos têm −10% de carga,
 *   arredondada a 0,5 kg. A mudança de carga é reportada pela maior carga do exercício.
 *   estMin é escalado pela proporção de séries restantes.
 * - curta: fica o principal, na ordem da ficha, até caber no tempo.
 */
import type { LoadAdjustResult, LoadChange, PlanExercise, WorkoutTemplate } from './types';

const r05 = (n: number) => Math.round(n * 2) / 2;

export function adjustLoad(t: WorkoutTemplate, cut: 15 | 30): LoadAdjustResult {
  const heavy = cut === 30;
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

/** Tira primeiro os acessórios do fim, depois séries (mínimo 2). `estimate` é a mesma conta de tempo da ficha. */
export function shorten(t: WorkoutTemplate, minutes: number, estimate: (e: PlanExercise[]) => number): WorkoutTemplate {
  let list = t.exercises.map((e) => ({ ...e, sets: [...e.sets] }));
  const over = () => estimate(list) > minutes;
  const drop = (n: number) => { const before = list[n - 1]; if (before?.pair) list[n - 1] = { ...before, pair: false }; list = list.filter((_, i) => i !== n); };
  while (over() && list.length > 1 && list.some((e) => !e.compound)) drop(list.map((e) => e.compound).lastIndexOf(false));
  while (over() && list.length > 2) drop(list.length - 1);
  while (over() && list.some((e) => e.sets.length > 2)) {
    const most = Math.max(...list.map((e) => e.sets.length));
    const n = list.map((e) => e.sets.length).lastIndexOf(most);
    list[n] = { ...list[n], sets: list[n].sets.slice(0, -1) };
  }
  while (over() && list.length > 1) drop(list.length - 1);
  return { ...t, exercises: list, estMin: Math.min(t.estMin, estimate(list)) };
}
