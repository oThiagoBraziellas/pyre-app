export interface RestClock {
  total: number;
  deadline: number;
  pausedAt?: number;
}

const FORGOTTEN_MS = 2 * 3600000;
interface OpenWorkout { startedAt: number; pausedAt?: number; pausedMs?: number; /** última série marcada ou retomada */ seenAt?: number; rest?: RestClock; sets: { done: boolean }[] }

/** Treino aberto há horas sem nenhuma série: devolve quando ele parou de verdade, para a noite não virar treino. */
export function forgottenAt(s: OpenWorkout, now: number): number | null {
  if (s.pausedAt) return null;
  const begin = s.startedAt + (s.pausedMs ?? 0);
  // Sessões antigas não guardam a última série: estima 3 minutos por série feita.
  const last = Math.max(begin, Math.max(s.seenAt ?? 0, s.rest?.deadline ?? 0) || begin + s.sets.filter((x) => x.done).length * 180000);
  return now - last > FORGOTTEN_MS ? last : null;
}

export function restLeft(clock: RestClock, now: number) {
  return Math.max(0, Math.ceil((clock.deadline - (clock.pausedAt ?? now)) / 1000));
}

export function changeRest(clock: RestClock, seconds: number, now: number): RestClock {
  const left = Math.max(1, restLeft(clock, now) + seconds);
  return { ...clock, total: Math.max(clock.total, left), deadline: (clock.pausedAt ?? now) + left * 1000 };
}

export function toggleRest(clock: RestClock, now: number): RestClock {
  return clock.pausedAt === undefined
    ? { ...clock, pausedAt: now }
    : { total: clock.total, deadline: clock.deadline + now - clock.pausedAt };
}
