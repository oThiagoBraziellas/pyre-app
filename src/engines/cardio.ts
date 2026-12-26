/** Contas de corrida e batimento. São estimativas de fórmula conhecida, não medida. */

/** Riegel (1977): tempo em outra distância. Vale entre 3,5 e 230 minutos; fora disso devolve `null`. */
export function predictTime(distanceM: number, sec: number, targetM: number): number | null {
  if (distanceM < 1000 || sec < 210) return null;
  const t = sec * (targetM / distanceM) ** 1.06;
  return t <= 230 * 60 ? Math.round(t) : null;
}

/** Corrida que melhor mostra a forma de agora: a de maior rendimento, trazida para 5 km. */
export function bestRun<T extends { distanceM: number; activeSec: number }>(runs: T[]): T | null {
  const ranked = runs.flatMap((r) => { const t = predictTime(r.distanceM, r.activeSec, 5000); return t ? [{ r, t }] : []; });
  return ranked.sort((a, b) => a.t - b.t)[0]?.r ?? null;
}

/** Batimento máximo por idade: 208 − 0,7 × idade (Tanaka, 2001). O de cada pessoa varia uns 10 para mais ou para menos. */
export const maxHeart = (age: number) => Math.round(208 - 0.7 * age);
/** Faixas do Colégio Americano de Medicina do Esporte, em parte do batimento máximo. */
const ZONES = [['Leve', 0.57, 0.63], ['Moderado', 0.64, 0.76], ['Forte', 0.77, 0.95], ['Máximo', 0.96, 1]] as const;
export const heartZones = (age: number) => ZONES.map(([name, a, b]) => ({ name, from: Math.round(maxHeart(age) * a), to: Math.round(maxHeart(age) * b) }));

/** Cintura dividida pela altura. Abaixo de 0,5 é a referência para adultos. */
export const waistRatio = (waistCm: number, heightCm: number) => (waistCm > 0 && heightCm > 0 ? Math.round((waistCm / heightCm) * 100) / 100 : null);
