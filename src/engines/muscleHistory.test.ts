import { lastTrained } from './muscleHistory';
import type { Session } from '../state/models';

test('considera a última série concluída por grupo, sem supor a região de exercícios desconhecidos', () => {
  const session: Session = {
    id: 'a', date: '2026-12-16', templateId: 'a', startedAt: 1, endedAt: 2, metrics: null, adjusted: false,
    sets: [{ name: 'Supino Reto', exerciseId: 'a', reps: 8, restSec: 60, done: true, weightKg: 12, setIndex: 0 }],
  };
  expect(lastTrained([
    session, { ...session, date: '2026-12-14' }, { ...session, date: '2026-12-18' },
    { ...session, date: '2026-12-17', endedAt: null },
    { ...session, sets: [{ ...session.sets[0], done: false, name: 'Stiff' }, { ...session.sets[0], name: 'Livre' }] },
  ], '2026-12-17')).toEqual({ Peito: '2026-12-16' });
});
