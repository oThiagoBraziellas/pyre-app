import type { WorkoutTemplate } from '../types';

export const tplA: WorkoutTemplate = {
  id: 'tA', letter: 'A', title: 'Peito e tríceps', muscles: ['peito', 'triceps'], estMin: 60,
  exercises: [
    { id: 'supino', name: 'Supino reto', muscle: 'peito', compound: true, sets: [
      { weightKg: 60, reps: 10, restSec: 90 }, { weightKg: 62.5, reps: 8, restSec: 90 }, { weightKg: 62.5, reps: 8, restSec: 90 }] },
    { id: 'crucifixo', name: 'Crucifixo', muscle: 'peito', compound: false, sets: [
      { weightKg: 14, reps: 12, restSec: 60 }, { weightKg: 14, reps: 12, restSec: 60 }, { weightKg: 14, reps: 12, restSec: 60 }] },
    { id: 'paralela', name: 'Paralela', muscle: 'triceps', compound: true, sets: [{ weightKg: null, reps: 10, restSec: 90 }] },
  ],
};
const mk = (id: string, letter: WorkoutTemplate['letter']): WorkoutTemplate => ({ ...tplA, id, letter, title: letter });
export const tplB = mk('tB', 'B');
export const tplC = mk('tC', 'C');
export const tplD = mk('tD', 'D');
