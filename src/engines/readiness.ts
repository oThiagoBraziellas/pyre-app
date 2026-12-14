import type { Readiness, SleepDebt } from './types';

/** Faixas: <30 normal (0%); 30–89 reduzir 15%; 90–179 reduzir 30%; ≥180 descanso (100%). */
export function readiness(debt: SleepDebt): Readiness {
  const d = Math.max(0, Math.round(debt.debtMin));
  if (d < 30) return { level: 'normal', volumeCutPct: 0, message: 'Prontidão normal · Carga mantida' };
  if (d >= 180) return { level: 'descanso', volumeCutPct: 100, message: `Dívida de sono: ${d} min. Descanso recomendado hoje.` };
  const pct = d < 90 ? 15 : 30;
  return { level: 'reduzir', volumeCutPct: pct, message: `Dívida de sono: ${d} min. Aliviar ${pct}% do volume hoje.` };
}
