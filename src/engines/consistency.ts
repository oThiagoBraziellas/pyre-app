/**
 * Constância por semana, não por dia: descanso faz parte do plano.
 * A semana atual nunca quebra a sequência. A cada 4 semanas, uma falha é perdoada sem zerar.
 */
export function weekStreak(done: number[], goal: number): { weeks: number; forgiven: boolean } {
  // done[0] = semana atual, done[1] = anterior...
  if (goal <= 0) return { weeks: 0, forgiven: false };
  let weeks = done[0] >= goal ? 1 : 0;
  let forgiven = false, since = 4;
  for (let i = 1; i < done.length; i++) {
    if (done[i] >= goal) { weeks += 1; since += 1; continue; }
    // Só perdoa se a semana anterior à falha foi cumprida.
    if (since < 4 || !(done[i + 1] >= goal)) break;
    forgiven = true; since = 0;
  }
  return { weeks, forgiven };
}
