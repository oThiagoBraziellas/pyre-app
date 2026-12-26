import { bests, intervalAt, fastState, newRecords, oneRepMax, platesPerSide, recovery, warmup, weeklyGoal, bmi } from './index';
import { defaultTemplates, EXERCISES, PROGRAMS, programTemplates, exerciseByKey } from '../state/catalog';
import { FRAMES, THUMBS } from '../ui/figure/frames';

const set = (name: string, weightKg: number, reps: number, done = true) => ({ exerciseId: name, name, weightKg, reps, done });

it('todo exercício tem demonstração, instruções e nome único', () => {
  expect(EXERCISES.length).toBeGreaterThan(100);
  expect(new Set(EXERCISES.map((e) => e.name)).size).toBe(EXERCISES.length);
  expect(new Set(EXERCISES.map((e) => e.key)).size).toBe(EXERCISES.length);
  for (const e of EXERCISES) {
    expect(FRAMES[e.key].length).toBeGreaterThan(0);
    expect(THUMBS[e.key]).toBeDefined();
    expect(e.steps.length).toBeGreaterThanOrEqual(3);
    expect(e.mistake).toBeTruthy();
  }
});
it('programas usam exercícios que existem e cabem nas quatro letras', () => {
  for (const p of PROGRAMS) {
    expect(p.sheets.length).toBeLessThanOrEqual(4);
    for (const [, list] of p.sheets) for (const [k] of list) expect(exerciseByKey(k)).toBeDefined();
    if (p.id === 'casa') expect(p.sheets.flatMap(([, l]) => l).every(([k]) => exerciseByKey(k)!.equip === 'Peso do corpo')).toBe(true);
  }
  const easy = programTemplates(PROGRAMS[0], { experience: 'iniciante', sex: 'F' });
  expect(easy[0].exercises[0].sets[0].weightKg).toBe(15);
  expect(defaultTemplates('musculacao', [], { place: 'casa' })[0].title).toBe('Superior em casa');
});
it('estima força máxima só até 12 repetições', () => {
  expect(oneRepMax(100, 1)).toBe(100);
  expect(oneRepMax(60, 10)).toBe(80);
  expect(oneRepMax(60, 15)).toBeNull();
  expect(oneRepMax(0, 8)).toBeNull();
});
it('monta as anilhas de cada lado', () => {
  expect(platesPerSide(100).plates).toEqual([25, 15]);
  expect(platesPerSide(62.5).plates).toEqual([20, 1.25]);
  expect(platesPerSide(20)).toMatchObject({ plates: [], onlyBar: true, missing: 0 });
  expect(platesPerSide(10)).toMatchObject({ onlyBar: true });
  expect(platesPerSide(61).missing).toBeCloseTo(1);
});
it('aquece subindo até a carga', () => {
  expect(warmup(12)).toEqual([]);
  expect(warmup(100)).toEqual([{ weightKg: 50, reps: 8 }, { weightKg: 70, reps: 5 }, { weightKg: 85, reps: 2 }]);
});
it('recuperação usa o treino que mais pesa', () => {
  const r = recovery([{ muscle: 'Peito', sets: 12, hoursAgo: 36 }, { muscle: 'Peito', sets: 1, hoursAgo: 100 }, { muscle: 'Costas', sets: 3, hoursAgo: 72 }]);
  expect(r).toEqual({ Peito: 0.5, Costas: 1 });
  expect(recovery([{ muscle: 'Peito', sets: 1, hoursAgo: 0 }]).Peito).toBeCloseTo(5 / 6);
});
it('recorde precisa de histórico e ignora série não feita', () => {
  const old = [set('Supino', 60, 8), set('Flexão', 0, 15)];
  expect(newRecords([set('Supino', 62.5, 8), set('Rosca', 20, 10)], old).map((r) => r.name)).toEqual(['Supino']);
  expect(newRecords([set('Supino', 90, 8, false)], old)).toEqual([]);
  expect(newRecords([set('Flexão', 0, 18)], old)).toHaveLength(1);
  expect(bests([set('A', 50, 10), set('A', 60, 3)]).A.weightKg).toBe(50);
  expect(newRecords([set('Leg', 60, 15)], [set('Leg', 60, 12)])).toHaveLength(1);
  expect(newRecords([set('Leg', 60, 12)], [set('Leg', 60, 15)])).toEqual([]);
});
const day = (i: number) => new Date(Date.UTC(2026, 10, 1 + i)).toISOString().slice(0, 10);
it('meta semanal aprende com o peso, pede três semanas e muda no máximo 15%', () => {
  const food = Array.from({ length: 21 }, (_, i) => ({ date: day(i), kcal: 2500 }));
  const scale = (to: number, last = 21) => [0, 1, 2, 3].map((n) => ({ date: day(Math.round((last * n) / 3)), kg: 80 + ((to - 80) * n) / 3 }));
  expect(weeklyGoal(scale(80), food, 2400, 'manutencao', 1700)).toMatchObject({ kcal: 2500, spentKcal: 2500, kgPerWeek: 0 });
  expect(weeklyGoal(scale(83), food, 2400, 'perda', 1700)!.kcal).toBe(2040);
  expect(weeklyGoal(scale(83), food, 1300, 'perda', 900)!.kcal).toBe(1200);
  expect(weeklyGoal(scale(80, 14), food, 2400, 'perda', 1700)).toBeNull();
  expect(weeklyGoal(scale(80).slice(0, 2), food, 2400, 'perda', 1700)).toBeNull();
  expect(weeklyGoal(scale(80), food.slice(0, 10), 2400, 'perda', 1700)).toBeNull();
});
it('imc, jejum e intervalos', () => {
  expect(bmi(70, 175)).toMatchObject({ value: 22.9, range: 'Na faixa de referência' });
  expect(bmi(62, 170).low).toBe(false);
  expect(bmi(62, 170, 65)).toMatchObject({ low: true, range: 'Abaixo da faixa' });
  expect(fastState({ startedAt: 0, endedAt: null, goalH: 16 }, 8 * 3600000)).toMatchObject({ value: 0.5, done: false });
  const p = { work: 20, rest: 10, rounds: 8 };
  expect(intervalAt(p, 0)).toMatchObject({ phase: 'forca', round: 1, left: 20 });
  expect(intervalAt(p, 25)).toMatchObject({ phase: 'descanso', round: 1, left: 5 });
  expect(intervalAt(p, 230)).toMatchObject({ phase: 'fim' });
});
