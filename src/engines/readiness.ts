/**
 * Prontidão transparente: só a noite e a resposta da pessoa, sem nota de 0 a 100.
 * Cansaço alto ou menos de 6 h de sono sugere −15% de volume; os dois juntos, −30%.
 * É sempre uma sugestão: nada muda sem a pessoa aplicar. Dor não entra aqui de propósito
 * (adaptar exercício por dor é dispositivo médico para a ANVISA).
 */
import type { Readiness } from './types';
import { fmtDur } from './util/format';

export type EnergyLevel = 1 | 2 | 3; // cansado, normal, disposto
export const SHORT_NIGHT = 360;

export function readiness({ sleepMin, energy }: { sleepMin?: number; energy?: EnergyLevel }): Readiness {
  const short = !!sleepMin && sleepMin < SHORT_NIGHT;
  const tired = energy === 1;
  if (!short && !tired) return { level: 'normal', volumeCutPct: 0, message: 'Treino como planejado.' };
  const why = [short && `dormiu ${fmtDur(sleepMin!)}`, tired && 'acordou com cansaço'].filter(Boolean).join(' e ');
  return { level: 'reduzir', volumeCutPct: short && tired ? 30 : 15, message: `Você ${why}. Se quiser, faça uma versão mais leve.` };
}
