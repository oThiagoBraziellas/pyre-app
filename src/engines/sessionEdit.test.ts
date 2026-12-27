import { blocksOf, insertExercise, moveExercise, removeExercise, replaceExercise, restoreExercise } from './sessionEdit';

const row = (exerciseId: string, setIndex: number, done = false, pair?: string) => ({ exerciseId, name: exerciseId, weightKg: 10, reps: 8, restSec: 60, done, setIndex, pair });
const sets = [row('a', 0, true), row('a', 1), row('b', 0), row('b', 1), row('c', 0)];
const order = (s: ReturnType<typeof row>[]) => blocksOf(s).map((b) => b.join('+')).join(' ');
const novo = { id: 'n', name: 'Novo', weightKg: 20, reps: 12, restSec: 90 };

describe('mudar o treino no meio', () => {
  it('desce o atual e o próximo assume, sem perder série feita', () => {
    const r = moveExercise(sets, 'a', 'a', 1);
    expect(order(r.sets)).toBe('b a c'); expect(r.current).toBe('b');
    expect(r.sets.filter((x) => x.done)).toEqual([sets[0]]); expect(r.sets).toHaveLength(5);
  });
  it('sobe um que está longe sem trocar o atual, e assume ao chegar no lugar dele', () => {
    const once = moveExercise(sets, 'a', 'c', -1);
    expect([order(once.sets), once.current]).toEqual(['a c b', 'a']);
    const twice = moveExercise(once.sets, once.current, 'c', -1);
    expect([order(twice.sets), twice.current]).toEqual(['c a b', 'c']);
  });
  it('leva para o fim e respeita as pontas', () => {
    expect(order(moveExercise(sets, 'a', 'a', 'fim').sets)).toBe('b c a');
    expect(moveExercise(sets, 'a', 'a', -1).sets).toBe(sets);
    expect(moveExercise(sets, 'a', 'c', 1).sets).toBe(sets);
  });
  it('exercício já terminado que ocupa o lugar não vira o atual', () => {
    const done = [row('a', 0), row('b', 0, true)];
    expect(moveExercise(done, 'a', 'a', 1).current).toBe('a');
  });
  it('combinados andam juntos', () => {
    const p = [row('a', 0, false, 'g'), row('b', 0, false, 'g'), row('c', 0)];
    expect(order(moveExercise(p, 'c', 'b', 1).sets)).toBe('c a+b');
    expect(order(insertExercise(p, 'a', novo))).toBe('a+b n c');
  });
  it('tira só o que falta e nunca esvazia a sessão', () => {
    const r = removeExercise(sets, 'a', 'a');
    expect(r.sets.filter((x) => x.exerciseId === 'a')).toEqual([sets[0]]); expect(r.current).toBe('b');
    const one = [row('a', 0)]; expect(removeExercise(one, 'a', 'a').sets).toBe(one);
  });
  it('desfazer devolve no lugar e mantém o que foi marcado depois', () => {
    const cut = removeExercise(sets, 'a', 'b').sets.map((r) => r.exerciseId === 'a' ? { ...r, done: true } : r);
    const back = restoreExercise(cut, sets.filter((r) => r.exerciseId === 'b'), ['a', 'b', 'c']);
    expect(order(back)).toBe('a b c'); expect(back.filter((r) => r.done)).toHaveLength(2);
    expect(restoreExercise(back, sets.filter((r) => r.exerciseId === 'b'), ['a', 'b', 'c'])).toHaveLength(5);
  });
  it('troca só as séries que faltam', () => {
    const r = replaceExercise(sets, 'a', 'a', novo);
    expect(r.current).toBe('n'); expect(r.sets.map((x) => `${x.exerciseId}${x.setIndex}`)).toEqual(['a0', 'n0', 'b0', 'b1', 'c0']);
    expect(replaceExercise(sets, 'a', 'c', novo).current).toBe('a');
  });
});
