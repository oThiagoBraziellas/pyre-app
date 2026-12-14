/**
 * Rotação de fichas: ordem A→B→C→D pela letra. Hoje não é dia de treino → template null.
 * Se já houve sessão hoje, devolve a mesma ficha. Senão, a ficha seguinte à última sessão
 * (maior data; empate = último do histórico). Sem histórico → primeira ficha.
 */
import type { NextTemplateResult, SessionHistoryItem, Weekday, WorkoutTemplate } from './types';
import { weekdayOf } from './util/date';

export function nextTemplate(templates: WorkoutTemplate[], history: SessionHistoryItem[], trainingDays: Weekday[], todayISO: string): NextTemplateResult {
  const isTrainingDay = trainingDays.includes(weekdayOf(todayISO) as Weekday);
  const ordered = [...templates].sort((a, b) => a.letter.localeCompare(b.letter));
  if (!isTrainingDay || ordered.length === 0) return { template: null, isTrainingDay };
  let last: SessionHistoryItem | null = null;
  for (const h of history) {
    if (h.date > todayISO) continue;
    if (!last || h.date >= last.date) last = h;
  }
  if (!last) return { template: ordered[0], isTrainingDay };
  const idx = ordered.findIndex((t) => t.id === last!.templateId);
  if (idx < 0) return { template: ordered[0], isTrainingDay };
  if (last.date === todayISO) return { template: ordered[idx], isTrainingDay };
  return { template: ordered[(idx + 1) % ordered.length], isTrainingDay };
}
