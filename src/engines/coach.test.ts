import { closeDay, earlierBed, nextSet, sleepDebt } from './index';
import { food } from './__fixtures__/taco';

const TACO = () => (jest.requireActual('../../assets/data/taco.json') as { name: string; kcal: number; proteinG: number }[]);
const dish = (id: string, name: string, grams: number) => ({ id, title: id, items: [{ food: food(name), grams }] });

describe('fechar o dia', () => {
  const strong = [...TACO()].filter((f) => f.kcal > 80 && f.kcal < 200).sort((a, b) => b.proteinG - a.proteinG)[0];
  const weak = TACO().find((f) => f.proteinG < 1 && f.kcal > 30)!;
  const list = [dish('fraco', weak.name, 100), dish('forte', strong.name, 100), dish('enorme', strong.name, 2000)];
  it('sugere só o que cabe nas calorias e ajuda na proteína', () => {
    expect(closeDay(list, { kcal: 400, proteinG: 40 }).map((r) => r.id)).toEqual(['forte']);
  });
  it('não sugere nada quando a proteína já fechou ou não cabe mais comida', () => {
    expect(closeDay(list, { kcal: 400, proteinG: 0 })).toEqual([]);
    expect(closeDay(list, { kcal: -50, proteinG: 40 })).toEqual([]);
  });
});

describe('sono', () => {
  it('soma só o que faltou e ignora noite sem registro', () => {
    expect(sleepDebt([420, 0, 540, 450], 480)).toBe(90);
  });
  const base = { bedMin: 1380, wakeMin: 420, goalMin: 480 };
  it('antecipa a hora de deitar quando amanhã começa mais cedo', () => {
    expect(earlierBed({ ...base, firstMin: 420 })).toEqual({ wake: 360, bed: 1320 });
  });
  it('não mexe na rotina quando ela já serve', () => {
    expect(earlierBed({ ...base, firstMin: 600 })).toBeNull();
    expect(earlierBed({ ...base, firstMin: null })).toBeNull();
  });
});

describe('próxima série', () => {
  it('ajusta a carga pelo esforço da série anterior', () => {
    expect(nextSet({ weightKg: 60, reps: 10, effort: 'facil' }, { weightKg: 60, reps: 10 })?.weightKg).toBe(62.5);
    expect(nextSet({ weightKg: 60, reps: 8, effort: 'dificil' }, { weightKg: 60, reps: 10 })?.weightKg).toBe(57.5);
  });
  it('cala quando foi no ponto, sem carga ou já ajustado', () => {
    expect(nextSet({ weightKg: 60, reps: 10, effort: 'ok' }, { weightKg: 60, reps: 10 })).toBeNull();
    expect(nextSet({ weightKg: 0, reps: 10, effort: 'facil' }, { weightKg: 0, reps: 10 })).toBeNull();
    expect(nextSet({ weightKg: 60, reps: 10, effort: 'facil' }, { weightKg: 62.5, reps: 10 })).toBeNull();
  });
});
