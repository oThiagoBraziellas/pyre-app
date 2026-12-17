import type { PlanExercise, WorkoutTemplate } from '@/engines/types';
import type { MannequinKey } from '@/ui/mannequins';

export interface CatalogExercise { key: string; name: string; muscle: string; compound: boolean; mannequin?: MannequinKey; reps: number; restSec: number; kg: number | null }

// Pose verificada por exercício. Fichas antigas podem ter mannequinKey incompatível.
export const EXERCISES: CatalogExercise[] = [
  { key: 'supino', name: 'Supino Reto', muscle: 'Peito', compound: true, mannequin: '094', reps: 10, restSec: 90, kg: 50 },
  { key: 'supino-inclinado', name: 'Supino Inclinado Halteres', muscle: 'Peito', compound: true, mannequin: '095', reps: 10, restSec: 90, kg: 20 },
  { key: 'crucifixo', name: 'Crucifixo', muscle: 'Peito', compound: false, mannequin: '097', reps: 12, restSec: 60, kg: 12 },
  { key: 'flexao', name: 'Flexão de Braço', muscle: 'Peito', compound: true, mannequin: '103', reps: 15, restSec: 60, kg: null },
  { key: 'desenvolvimento', name: 'Desenvolvimento Halteres', muscle: 'Ombro', compound: true, mannequin: '085', reps: 10, restSec: 90, kg: 16 },
  { key: 'elevacao-lateral', name: 'Elevação Lateral', muscle: 'Ombro', compound: false, mannequin: 'v1169', reps: 12, restSec: 60, kg: 8 },
  { key: 'barra-fixa', name: 'Barra Fixa Pronada', muscle: 'Costas', compound: true, reps: 8, restSec: 120, kg: null },
  { key: 'remada-curvada', name: 'Remada Curvada', muscle: 'Costas', compound: true, mannequin: '092', reps: 10, restSec: 90, kg: 70 },
  { key: 'puxada-alta', name: 'Puxada Alta', muscle: 'Costas', compound: true, reps: 12, restSec: 90, kg: 55 },
  { key: 'remada-unilateral', name: 'Remada Unilateral', muscle: 'Costas', compound: false, mannequin: '093', reps: 10, restSec: 60, kg: 26 },
  { key: 'rosca-direta', name: 'Rosca Direta Barra', muscle: 'Bíceps', compound: false, reps: 10, restSec: 60, kg: 30 },
  { key: 'rosca-martelo', name: 'Rosca Martelo', muscle: 'Bíceps', compound: false, mannequin: '075', reps: 12, restSec: 60, kg: 14 },
  { key: 'triceps-frances', name: 'Tríceps Francês', muscle: 'Tríceps', compound: false, mannequin: '079', reps: 12, restSec: 60, kg: 14 },
  { key: 'triceps-banco', name: 'Tríceps no Banco', muscle: 'Tríceps', compound: false, mannequin: '081', reps: 12, restSec: 60, kg: null },
  { key: 'agachamento', name: 'Agachamento Livre', muscle: 'Quadríceps', compound: true, mannequin: 'v1025', reps: 10, restSec: 90, kg: 70 },
  { key: 'agachamento-goblet', name: 'Agachamento Goblet', muscle: 'Quadríceps', compound: true, mannequin: '049', reps: 12, restSec: 90, kg: 20 },
  { key: 'bulgaro', name: 'Agachamento Búlgaro', muscle: 'Quadríceps', compound: true, mannequin: '069', reps: 10, restSec: 90, kg: 12 },
  { key: 'avanco', name: 'Avanço', muscle: 'Glúteos', compound: true, mannequin: 'v1061', reps: 12, restSec: 60, kg: 10 },
  { key: 'terra', name: 'Levantamento Terra', muscle: 'Posterior', compound: true, reps: 8, restSec: 120, kg: 80 },
  { key: 'stiff', name: 'Stiff', muscle: 'Posterior', compound: true, mannequin: '058', reps: 10, restSec: 90, kg: 50 },
  { key: 'elevacao-pelvica', name: 'Elevação Pélvica', muscle: 'Glúteos', compound: true, mannequin: '136', reps: 12, restSec: 90, kg: 60 },
  { key: 'panturrilha', name: 'Panturrilha em Pé', muscle: 'Panturrilha', compound: false, reps: 15, restSec: 45, kg: 30 },
  { key: 'swing', name: 'Kettlebell Swing', muscle: 'Posterior', compound: true, mannequin: '062', reps: 15, restSec: 60, kg: 16 },
  { key: 'prancha', name: 'Prancha', muscle: 'Abdômen', compound: false, mannequin: '109', reps: 45, restSec: 45, kg: null },
  { key: 'abdominal', name: 'Abdominal Supra', muscle: 'Abdômen', compound: false, mannequin: '139', reps: 20, restSec: 45, kg: null },
  { key: 'corrida', name: 'Corrida Contínua', muscle: 'Cardio', compound: false, mannequin: '024', reps: 30, restSec: 0, kg: null },
  { key: 'cardio', name: 'Polichinelo', muscle: 'Cardio', compound: false, mannequin: '037', reps: 40, restSec: 30, kg: null },
  { key: 'alongamento', name: 'Alongamento Final', muscle: 'Mobilidade', compound: false, mannequin: '187', reps: 60, restSec: 0, kg: null },
];
export const sequences: Partial<Record<MannequinKey, MannequinKey[]>> = {
  '103': ['103', '104'],
  '092': ['092', '091'],
  v1025: ['v1025', 'v1031', 'v1037', 'v1040', 'v1037', 'v1031'],
  v1061: ['v1061', 'v1067', 'v1073', 'v1067'],
  v1169: ['v1169', 'v1175', 'v1181', 'v1175'],
};

export const exerciseByKey = (k: string) => EXERCISES.find((e) => e.key === k);
export const exerciseByName = (n: string) => EXERCISES.find((e) => e.name === n);

let seq = 0;
export function toPlanExercise(e: CatalogExercise, sets = 3): PlanExercise {
  seq += 1;
  return {
    id: `${e.key}-${Date.now().toString(36)}-${seq}`, name: e.name, muscle: e.muscle, compound: e.compound, mannequinKey: e.mannequin,
    sets: Array.from({ length: sets }, () => ({ weightKg: e.kg, reps: e.reps, restSec: e.restSec })),
    repsLabel: e.kg === null && e.muscle !== 'Cardio' && e.muscle !== 'Abdômen' ? 'PC' : undefined,
  };
}

const estMin = (ex: PlanExercise[]) => Math.round(ex.reduce((a, e) => a + e.sets.reduce((b, s) => b + 1 + s.restSec / 60, 0), 0) + 5);

function template(id: string, letter: WorkoutTemplate['letter'], title: string, keys: [string, number][]): WorkoutTemplate {
  const exercises = keys.map(([k, n]) => toPlanExercise(exerciseByKey(k)!, n));
  return { id, letter, title, muscles: Array.from(new Set(exercises.map((e) => e.muscle))), exercises, estMin: estMin(exercises) };
}
export { estMin as estimateMinutes };

// Gera a rotação inicial conforme o tipo de treino e os músculos prioritários (+1 série nos prioritários).
export function defaultTemplates(type: 'musculacao' | 'corrida' | 'esportes', priority: string[]): WorkoutTemplate[] {
  const bump = (k: string, n: number): [string, number] => {
    const e = exerciseByKey(k)!;
    return [k, priority.some((p) => e.muscle.toLowerCase().startsWith(p.toLowerCase().slice(0, 5))) ? n + 1 : n];
  };
  if (type === 'corrida') {
    return [
      template('tpl-a', 'A', 'Corrida contínua', [['corrida', 1], ['alongamento', 1]]),
      template('tpl-b', 'B', 'Força para corrida', [bump('agachamento-goblet', 3), bump('avanco', 3), bump('panturrilha', 3), ['prancha', 3]]),
      template('tpl-c', 'C', 'Intervalado', [['cardio', 6], ['swing', 3], ['alongamento', 1]]),
    ];
  }
  if (type === 'esportes') {
    return [
      template('tpl-a', 'A', 'Potência e Pernas', [bump('agachamento', 4), bump('bulgaro', 3), bump('swing', 3), ['prancha', 3]]),
      template('tpl-b', 'B', 'Superiores', [bump('supino', 4), bump('barra-fixa', 4), bump('desenvolvimento', 3), bump('remada-unilateral', 3)]),
      template('tpl-c', 'C', 'Posterior e Core', [bump('terra', 4), bump('elevacao-pelvica', 3), ['abdominal', 3], ['cardio', 4]]),
    ];
  }
  return [
    template('tpl-a', 'A', 'Peito e Ombro', [bump('supino', 4), bump('supino-inclinado', 3), bump('desenvolvimento', 3), bump('elevacao-lateral', 3), bump('triceps-frances', 3)]),
    template('tpl-b', 'B', 'Costas e Bíceps', [bump('barra-fixa', 4), bump('remada-curvada', 4), bump('puxada-alta', 3), bump('remada-unilateral', 3), bump('rosca-direta', 3), bump('rosca-martelo', 3)]),
    template('tpl-c', 'C', 'Pernas', [bump('agachamento', 4), bump('stiff', 3), bump('bulgaro', 3), bump('elevacao-pelvica', 3), bump('panturrilha', 4), ['abdominal', 3]]),
  ];
}
