/**
 * Monta um treino para agora: o que a pessoa tem em mãos, quanto tempo tem e o que está descansado.
 * Também acha trocas para um exercício e o próximo passo de quem treina com o peso do corpo.
 */
export type Gear = 'halteres' | 'elastico' | 'kettlebell' | 'barra-fixa' | 'banco' | 'academia';
export interface Move { key: string; muscle: string; compound: boolean; equip: string; reps: number; restSec: number; unit?: 's' | 'min'; /** o que precisa ter */ needs: Gear[]; /** só para quem já treina há tempo */ hard: boolean }
export interface MontarInput {
  pool: Move[]; gear: Gear[]; muscles: string[]; minutes: number; hard: boolean;
  /** 0 cansado, 1 descansado */ fresh?: Record<string, number>;
  /** feitos há pouco: ficam para depois */ recent?: string[]; favorites?: string[];
  /** muda a escolha quando a pessoa pede outro */ seed?: number;
  /** circuito: pouco descanso e várias voltas */ circuit?: boolean;
}
export interface Picked { key: string; sets: number; restSec: number }

export const fits = (m: Move, gear: Gear[]) => gear.includes('academia') || m.needs.every((g) => gear.includes(g));

/** Segundos de um exercício, com a troca para o próximo. */
export const moveSeconds = (m: Pick<Move, 'reps' | 'unit'>, sets: number, restSec: number) => sets * ((m.unit === 'min' ? m.reps * 60 : m.unit === 's' ? m.reps : 40) + restSec) + 30;

// Sorteio estável: o mesmo pedido devolve o mesmo treino.
const jitter = (key: string, seed: number) => { let h = seed * 2654435761 | 0; for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h ^ (h >>> 15)) >>> 0) / 2 ** 32; };

export function montar(i: MontarInput): Picked[] {
  const seed = (i.seed ?? 0) + 1;
  // Músculo cansado sai, a não ser que sobrem menos de dois.
  const rested = i.muscles.filter((m) => (i.fresh?.[m] ?? 1) >= 0.5);
  const muscles = rested.length >= Math.min(2, i.muscles.length) ? rested : i.muscles;
  const pool = i.pool.filter((m) => muscles.includes(m.muscle) && fits(m, i.gear) && (i.hard || !m.hard) && m.unit !== 'min');
  const score = (m: Move, first: boolean) => jitter(m.key, seed) + (first && m.compound ? 1 : 0) + (i.favorites?.includes(m.key) ? 0.4 : 0) - (i.recent?.includes(m.key) ? 0.6 : 0)
    // com aparelho em mãos, vale usar
    + (m.needs.length && !i.gear.includes('academia') ? 0.35 : 0);
  const sets = i.circuit ? 4 : i.minutes < 20 ? 2 : 3;
  const chosen: Move[] = []; let left = i.minutes * 60;
  for (let round = 0; round < 4; round++) for (const muscle of muscles) {
    const best = pool.filter((m) => m.muscle === muscle && !chosen.includes(m)).sort((a, b) => score(b, !round) - score(a, !round))[0];
    if (!best) continue;
    const cost = moveSeconds(best, sets, i.circuit ? 20 : best.restSec);
    if (cost > left && chosen.length) continue;
    chosen.push(best); left -= cost;
  }
  // Os que usam vários músculos vêm antes; abdômen fecha.
  const rank = (m: Move) => (m.muscle === 'Abdômen' ? 2 : m.compound ? 0 : 1);
  return (i.circuit ? chosen : [...chosen].sort((a, b) => rank(a) - rank(b))).map((m) => ({ key: m.key, sets, restSec: i.circuit ? 20 : m.restSec }));
}

/** Trocas para o mesmo músculo, da mais parecida para a menos. Uma por aparelho primeiro, para dar escolha de verdade. */
export function trocas(e: Move, pool: Move[], gear: Gear[] = ['academia'], limit = 4): string[] {
  const near = pool.filter((m) => m.key !== e.key && m.muscle === e.muscle && m.unit === e.unit && fits(m, gear))
    .sort((a, b) => Number(b.compound === e.compound) - Number(a.compound === e.compound) || Number(a.hard) - Number(b.hard));
  const one = near.filter((m, i) => near.findIndex((x) => x.equip === m.equip) === i);
  return [...one, ...near.filter((m) => !one.includes(m))].slice(0, limit).map((m) => m.key);
}

/** Onde a pessoa está em uma sequência de dificuldade: `at` é o passo de agora, `ready` diz que já pode subir. */
export function passo(steps: { key: string; goal: number }[], tries: { key: string; reps: number[] }[]): { at: number; ready: boolean; best: number } {
  const closed = (s: { key: string; goal: number }) => tries.filter((t) => t.key === s.key && t.reps.filter((r) => r >= s.goal).length >= 3).length;
  // Dois treinos com três séries no alvo liberam o próximo passo.
  let at = 0;
  steps.forEach((s, n) => { if (tries.some((t) => t.key === s.key)) at = n; });
  return { at, ready: closed(steps[at]) >= 2, best: Math.max(0, ...tries.filter((t) => t.key === steps[at].key).flatMap((t) => t.reps)) };
}
