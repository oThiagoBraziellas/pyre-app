/**
 * Dívida de sono — regra adotada:
 * - Janela: as 7 noites com `date` em [hoje-6, hoje]. Noite sem registro não entra na média
 *   nem gera déficit (falta de dado não é dívida).
 * - avg7dMin = média arredondada dos registros da janela (0 se não houver).
 * - debtMin = soma dos déficits das 3 noites mais recentes da janela (hoje, ontem, anteontem),
 *   déficit = max(0, meta - minutos dormidos), limitada a 240 min. Dívida antiga não se acumula
 *   para sempre: só as 3 últimas noites contam.
 * - recoveryMinIfBedAt = minutos acima da meta que cabem entre o horário-alvo de dormir e o de
 *   acordar: max(0, (acordar - deitar) mod 24h - meta). Só vale se houver dívida (senão 0).
 *   Não é limitado à dívida: a tela mostra o ganho da janela (ex.: 22:45→07:30 = 8h45 → 45 min).
 * Exemplo da tela: média 7h18m (438), meta 8h (480), últimas noites 460/460/480 → dívida 40 min;
 * dormir 22:45 e acordar 07:30 recupera 45 min.
 */
import type { SleepDebt, SleepLog } from './types';
import { isoToDayNum } from './util/date';

export const SLEEP_DEBT_CAP_MIN = 240;
export const SLEEP_DEBT_NIGHTS = 3;

export function sleepDebt(logs: SleepLog[], goalMin: number, todayISO: string, bedtimeMin: number, wakeMin: number): SleepDebt {
  const today = isoToDayNum(todayISO);
  const byDay = new Map<number, number>();
  for (const l of logs) {
    const d = isoToDayNum(l.date);
    if (d <= today && d > today - 7) byDay.set(d, (byDay.get(d) ?? 0) + Math.max(0, l.minutes));
  }
  const vals = [...byDay.values()];
  const avg7dMin = vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
  let debt = 0;
  for (let i = 0; i < SLEEP_DEBT_NIGHTS; i++) {
    const m = byDay.get(today - i);
    if (m !== undefined) debt += Math.max(0, goalMin - m);
  }
  const debtMin = Math.min(SLEEP_DEBT_CAP_MIN, Math.round(debt));
  const window = (((wakeMin - bedtimeMin) % 1440) + 1440) % 1440;
  const recoveryMinIfBedAt = debtMin > 0 ? Math.max(0, Math.round(window - goalMin)) : 0;
  return { debtMin, avg7dMin, goalMin, recoveryMinIfBedAt };
}
