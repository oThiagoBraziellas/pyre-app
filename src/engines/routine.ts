// Rotina habitual e exceções por data. Funções puras: quem grava é src/state/prefs.ts.
import type { Block, BlockKind, Interval, Weekday } from './types';
import { addDaysIso, weekdayOf } from './util/date';

export interface WorkRules {
  work: Interval | null;
  /** dias com trabalho ou aula; ausente vale todos, como nas contas antigas */ workDays?: Weekday[];
  /** exceção por data: outro horário ou null para dia livre */ dayWork?: Record<string, Interval | null>;
}
export const shiftOf = (s: WorkRules, date: string): Interval | null =>
  s.dayWork && date in s.dayWork ? s.dayWork[date]
    : s.work && (!s.workDays || s.workDays.includes(weekdayOf(date) as Weekday)) ? s.work : null;

/** Horas ocupadas por trabalho ou aula na data. Turno que vira a noite ocupa também o começo do dia seguinte. */
export function workOn(s: WorkRules, date: string): Interval[] {
  const now = shiftOf(s, date); const before = shiftOf(s, addDaysIso(date, -1));
  return [
    ...(before && before.end <= before.start && before.end > 0 ? [{ start: 0, end: before.end }] : []),
    ...(now ? [{ start: now.start, end: now.end > now.start ? now.end : 1440 }] : []),
  ];
}

/** Ficha do bloco de treino, inclusive quando ele foi levado para outro dia. */
export const sheetOf = (id: string) => id.replace(/^train-/, '').replace(/(-adiado)+$/, '');

const GENERATED = /^(meal-.+|train-.+|study-main|study-review)$/;
const generated = (b: Block) => GENERATED.test(b.id) && !b.id.endsWith('-adiado');

/**
 * Mudar uma preferência refaz só os blocos das áreas afetadas.
 * O que foi iniciado, concluído, pulado, adiado ou criado à mão fica como está.
 */
export function refreshKinds(blocks: Block[], fresh: Block[], kinds: BlockKind[]): Block[] {
  const kept = blocks.filter((b) => !kinds.includes(b.kind) || b.status !== 'pendente' || !generated(b));
  const taken = new Set(kept.map((b) => b.id));
  const training = kept.some((b) => b.kind === 'treino');
  const added = fresh.filter((b) => kinds.includes(b.kind) && !taken.has(b.id) && !(b.kind === 'treino' && training));
  return [...kept, ...added].sort((a, b) => a.start - b.start);
}
