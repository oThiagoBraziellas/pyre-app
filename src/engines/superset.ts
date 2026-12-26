import type { PlanExercise, SetLog } from './types';

/** Junta exercícios marcados com `pair` ao seguinte. Devolve o grupo de cada um, só para quem tem par. */
export function pairGroups(exercises: Pick<PlanExercise, 'id' | 'pair'>[]): Record<string, string> {
  const out: Record<string, string> = {};
  exercises.forEach((e, i) => {
    const joined = i > 0 && exercises[i - 1].pair;
    if (joined) out[e.id] = out[exercises[i - 1].id];
    else if (e.pair && i < exercises.length - 1) out[e.id] = e.id;
  });
  return out;
}

type Row = SetLog & { setIndex: number; pair?: string };
/** Depois de concluir uma série combinada: vai direto ao par; só descansa quando a volta fecha. */
export function afterSet(sets: Row[], row: Row): { current: string; rest: boolean } {
  const stay = { current: row.exerciseId, rest: true };
  if (!row.pair) return stay;
  const group = sets.filter((s) => s.pair === row.pair);
  const ids = [...new Set(group.map((s) => s.exerciseId))];
  const open = (s: Row) => !s.done && s !== row && !(s.exerciseId === row.exerciseId && s.setIndex === row.setIndex);
  const same = group.find((s) => open(s) && s.exerciseId !== row.exerciseId && s.setIndex <= row.setIndex && ids.indexOf(s.exerciseId) > ids.indexOf(row.exerciseId));
  if (same) return { current: same.exerciseId, rest: false };
  const next = group.filter(open).sort((a, b) => a.setIndex - b.setIndex || ids.indexOf(a.exerciseId) - ids.indexOf(b.exerciseId))[0];
  return next ? { current: next.exerciseId, rest: true } : stay;
}
