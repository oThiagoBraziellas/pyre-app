import { exerciseByName } from '../state/catalog';
import type { Session } from '../state/models';

export function lastTrained(sessions: Session[], today: string) {
  const latest: Record<string, string> = {};
  for (const session of sessions) {
    if (!session.endedAt || session.date > today) continue;
    for (const set of session.sets) {
      if (!set.done) continue;
      const muscle = exerciseByName(set.name)?.muscle;
      if (muscle && session.date > (latest[muscle] ?? '')) latest[muscle] = session.date;
    }
  }
  return latest;
}
