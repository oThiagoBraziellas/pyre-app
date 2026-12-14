export interface RestClock {
  total: number;
  deadline: number;
  pausedAt?: number;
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
