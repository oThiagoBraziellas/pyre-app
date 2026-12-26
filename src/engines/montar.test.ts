import { AT_HOME, exerciseByKey, LADDERS, MOVES, PROGRAMS } from '../state/catalog';
import { fits, montar, moveSeconds, passo, trocas, type Gear } from './montar';

const BODY = ['Peito', 'Costas', 'Ombro', 'Quadríceps', 'Glúteos', 'Posterior', 'Abdômen'];
const move = (k: string) => MOVES.find((m) => m.key === k)!;
const secs = (p: ReturnType<typeof montar>) => p.reduce((n, x) => n + moveSeconds(move(x.key), x.sets, x.restSec), 0);

describe('montar treino', () => {
  it.each([[[]], [['halteres']], [['elastico']], [['barra-fixa', 'kettlebell']], [['academia']]] as Gear[][][])('com %p só usa o que a pessoa tem', (gear) => {
    for (let seed = 0; seed < 20; seed++) for (const minutes of [10, 20, 45, 60]) {
      const p = montar({ pool: MOVES, gear, muscles: BODY, minutes, hard: false, seed });
      expect(p.length).toBeGreaterThan(1);
      expect(new Set(p.map((x) => x.key)).size).toBe(p.length);
      for (const x of p) { expect(fits(move(x.key), gear)).toBe(true); expect(move(x.key).hard).toBe(false); }
      expect(secs(p)).toBeLessThanOrEqual(minutes * 60);
    }
  });
  it('o mesmo pedido repete e outro sorteio muda', () => {
    const ask = (seed: number) => montar({ pool: MOVES, gear: [], muscles: BODY, minutes: 30, hard: false, seed }).map((x) => x.key).join();
    expect(ask(1)).toBe(ask(1)); expect(new Set([1, 2, 3, 4].map(ask)).size).toBeGreaterThan(1);
  });
  it('deixa músculo cansado para depois, mas não fica sem treino', () => {
    const p = montar({ pool: MOVES, gear: ['academia'], muscles: ['Peito', 'Costas', 'Quadríceps'], minutes: 40, hard: false, fresh: { Peito: 0.2 } });
    expect(p.some((x) => move(x.key).muscle === 'Peito')).toBe(false);
    expect(montar({ pool: MOVES, gear: [], muscles: ['Peito'], minutes: 20, hard: false, fresh: { Peito: 0.1 } }).length).toBeGreaterThan(0);
  });
  it('circuito tem descanso curto', () => {
    const p = montar({ pool: MOVES, gear: [], muscles: ['Cardio', 'Quadríceps', 'Abdômen'], minutes: 20, hard: false, circuit: true });
    expect(p.length).toBeGreaterThan(2); expect(p.every((x) => x.restSec === 20 && x.sets === 4)).toBe(true);
  });
});

it('troca mantém o músculo e respeita o que há em casa', () => {
  const t = trocas(move('supino'), MOVES, ['halteres']);
  expect(t.length).toBeGreaterThan(1); expect(t).not.toContain('supino');
  for (const k of t) { expect(move(k).muscle).toBe('Peito'); expect(fits(move(k), ['halteres'])).toBe(true); }
});

describe('passo a passo', () => {
  const steps = [{ key: 'a', goal: 10 }, { key: 'b', goal: 10 }, { key: 'c', goal: 5 }];
  it('começa no primeiro e só libera com dois treinos no alvo', () => {
    expect(passo(steps, [])).toEqual({ at: 0, ready: false, best: 0 });
    expect(passo(steps, [{ key: 'a', reps: [10, 10, 10] }]).ready).toBe(false);
    expect(passo(steps, [{ key: 'a', reps: [10, 10, 10] }, { key: 'a', reps: [12, 11, 10] }])).toEqual({ at: 0, ready: true, best: 12 });
  });
  it('conta do passo mais difícil já tentado', () => { expect(passo(steps, [{ key: 'b', reps: [6] }])).toEqual({ at: 1, ready: false, best: 6 }); });
});

it('programas e sequências só citam exercícios que existem, e os de casa cabem em casa', () => {
  for (const k of [...PROGRAMS.flatMap((p) => p.sheets.flatMap(([, l]) => l.map(([x]) => x))), ...LADDERS.flatMap((l) => l.steps.map(([x]) => x))]) expect([k, !!exerciseByKey(k)]).toEqual([k, true]);
  const gear: Record<string, Gear[]> = { 'casa-halteres': ['halteres'], 'casa-elastico': ['elastico'], calistenia: ['barra-fixa'], 'hiit-casa': [], 'casa-inicio': [] };
  for (const [id, g] of Object.entries(gear)) for (const [, l] of PROGRAMS.find((p) => p.id === id)!.sheets) for (const [k] of l) expect([k, fits(move(k), g)]).toEqual([k, true]);
  expect(AT_HOME.size).toBeGreaterThan(80);
  for (const m of ['Peito', 'Costas', 'Ombro', 'Quadríceps', 'Glúteos', 'Panturrilha', 'Abdômen', 'Cardio', 'Mobilidade']) expect([m, MOVES.some((x) => x.muscle === m && AT_HOME.has(x.key))]).toEqual([m, true]);
});
