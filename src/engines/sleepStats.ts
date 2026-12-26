/**
 * Sono em dois números com respaldo: média e regularidade. Janela de 7 noites terminando hoje.
 * Noite sem registro não entra. Regularidade = desvio médio do meio do sono; precisa de 3 noites com horário.
 */
import type { SleepLog } from './types';
import { isoToDayNum } from './util/date';

export interface SleepStats { nights: number; avgMin: number | null; varyMin: number | null; onGoal: number }
type Night = SleepLog & { bed?: number; wake?: number };

export function sleepStats(logs: Night[], goalMin: number, today: string): SleepStats {
  const end = isoToDayNum(today);
  const week = logs.filter((l) => { const d = isoToDayNum(l.date); return l.minutes > 0 && d <= end && d > end - 7; });
  const mids = week.filter((l) => l.bed !== undefined).map((l) => {
    const m = l.bed! + l.minutes / 2;
    return m < 720 ? m + 1440 : m; // junta 23h30 e 0h30 na mesma noite
  });
  const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
  return {
    nights: week.length,
    avgMin: week.length ? Math.round(mean(week.map((l) => l.minutes))) : null,
    varyMin: mids.length >= 3 ? Math.round(mean(mids.map((m) => Math.abs(m - mean(mids))))) : null,
    onGoal: week.filter((l) => l.minutes >= goalMin).length,
  };
}
