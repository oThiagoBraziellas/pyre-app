/** Desafios pessoais: contam o que já foi registrado, sem ponto nem prêmio inventado. */
import { addDaysIso, isoToDayNum } from './util/date';

export type Measure = 'treinos' | 'km' | 'series' | 'noites' | 'estudo' | 'refeicoes';
export interface Challenge { id: string; title: string; measure: Measure; goal: number; days: number }
export const CHALLENGES: Challenge[] = [
  { id: 'treinos-12', title: '12 treinos em 30 dias', measure: 'treinos', goal: 12, days: 30 },
  { id: 'treinos-20', title: '20 treinos em 30 dias', measure: 'treinos', goal: 20, days: 30 },
  { id: 'series-100', title: '100 séries em 14 dias', measure: 'series', goal: 100, days: 14 },
  { id: 'km-20', title: '20 km em 30 dias', measure: 'km', goal: 20, days: 30 },
  { id: 'km-50', title: '50 km em 30 dias', measure: 'km', goal: 50, days: 30 },
  { id: 'noites-7', title: '7 noites na meta em 10 dias', measure: 'noites', goal: 7, days: 10 },
  { id: 'refeicoes-7', title: '7 dias anotando a comida', measure: 'refeicoes', goal: 7, days: 7 },
  { id: 'estudo-10', title: '10 horas de estudo em 14 dias', measure: 'estudo', goal: 10, days: 14 },
];
export interface Entry { date: string; measure: Measure; value: number }
export type ChallengeState = 'andando' | 'feito' | 'acabou';

export function challengeProgress(c: Challenge, from: string, entries: Entry[], today: string): { value: number; part: number; left: number; state: ChallengeState } {
  const end = addDaysIso(from, c.days - 1);
  const value = Math.round(entries.filter((e) => e.measure === c.measure && e.date >= from && e.date <= end).reduce((n, e) => n + e.value, 0) * 10) / 10;
  const left = Math.max(0, isoToDayNum(end) - isoToDayNum(today) + 1);
  return { value, part: Math.min(1, value / c.goal), left, state: value >= c.goal ? 'feito' : left ? 'andando' : 'acabou' };
}
