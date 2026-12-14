import { nextTemplate } from './rotation';
import { tplA, tplB, tplC, tplD } from './__fixtures__/workout';

const all = [tplC, tplA, tplD, tplB]; // ordem de entrada não importa
const days = [1, 3, 5] as const; // seg, qua, sex

test('sem histórico começa na A', () => {
  expect(nextTemplate(all, [], [...days], '2026-12-14')).toEqual({ template: tplA, isTrainingDay: true });
});

test('dia de descanso', () => {
  expect(nextTemplate(all, [], [...days], '2026-12-13')).toEqual({ template: null, isTrainingDay: false });
  expect(nextTemplate([], [], [...days], '2026-12-14')).toEqual({ template: null, isTrainingDay: true });
});

test('segue após a última sessão e volta para A depois da D', () => {
  expect(nextTemplate(all, [{ templateId: 'tA', date: '2026-12-09' }, { templateId: 'tB', date: '2026-12-11' }], [...days], '2026-12-14').template).toBe(tplC);
  expect(nextTemplate(all, [{ templateId: 'tD', date: '2026-12-11' }], [...days], '2026-12-14').template).toBe(tplA);
});

test('sessão de hoje mantém a ficha; futuras e desconhecidas são ignoradas', () => {
  expect(nextTemplate(all, [{ templateId: 'tB', date: '2026-12-14' }], [...days], '2026-12-14').template).toBe(tplB);
  expect(nextTemplate(all, [{ templateId: 'tA', date: '2026-12-11' }, { templateId: 'tC', date: '2026-12-20' }], [...days], '2026-12-14').template).toBe(tplB);
  expect(nextTemplate(all, [{ templateId: 'zz', date: '2026-12-11' }], [...days], '2026-12-14').template).toBe(tplA);
});

test('empate de data usa o último do histórico', () => {
  const h = [{ templateId: 'tA', date: '2026-12-11' }, { templateId: 'tC', date: '2026-12-11' }];
  expect(nextTemplate(all, h, [...days], '2026-12-14').template).toBe(tplD);
});
