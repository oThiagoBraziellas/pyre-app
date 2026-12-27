import { refreshKinds, shiftOf, workOn } from './routine';
import type { Block } from './types';

const nine = { start: 540, end: 1080 }; const night = { start: 1140, end: 420 };
const FRI = '2026-12-25'; const SAT = '2026-12-26';

test('sem dias escolhidos o horário vale todo dia, como nas contas antigas', () => {
  expect(workOn({ work: nine }, SAT)).toEqual([nine]);
});
test('dia de folga e exceção por data não mudam a rotina habitual', () => {
  const s = { work: nine, workDays: [1, 2, 3, 4, 5] as const as unknown as (0 | 1 | 2 | 3 | 4 | 5 | 6)[], dayWork: { [FRI]: null, [SAT]: { start: 600, end: 720 } } };
  expect(workOn(s, FRI)).toEqual([]);
  expect(workOn(s, SAT)).toEqual([{ start: 600, end: 720 }]);
  expect(workOn(s, '2026-12-27')).toEqual([]);
  expect(shiftOf(s, '2026-12-28')).toEqual(nine);
});
test('turno noturno ocupa a noite e a manhã seguinte', () => {
  expect(workOn({ work: night, workDays: [5] }, FRI)).toEqual([{ start: 1140, end: 1440 }]);
  expect(workOn({ work: night, workDays: [5] }, SAT)).toEqual([{ start: 0, end: 420 }]);
  expect(workOn({ work: { start: 1140, end: 0 }, workDays: [5] }, SAT)).toEqual([]);
});

const b = (id: string, kind: Block['kind'], start: number, status: Block['status'] = 'pendente'): Block => ({ id, kind, title: id, start, durationMin: 50, fixed: false, status, priority: 3 });
test('mudar o horário de treino não apaga o que já aconteceu hoje', () => {
  const day = [b('meal-cafe', 'refeicao', 480, 'feito'), b('train-a', 'treino', 1140), b('study-main', 'estudo', 1200, 'em_andamento')];
  const next = refreshKinds(day, [b('train-a', 'treino', 1080), b('meal-cafe', 'refeicao', 480), b('study-main', 'estudo', 1200)], ['treino']);
  expect(next.map((x) => [x.id, x.start, x.status])).toEqual([['meal-cafe', 480, 'feito'], ['train-a', 1080, 'pendente'], ['study-main', 1200, 'em_andamento']]);
});
test('treino iniciado ou concluído nunca é duplicado', () => {
  for (const status of ['em_andamento', 'feito', 'pulado'] as const)
    expect(refreshKinds([b('train-a', 'treino', 600, status)], [b('train-b', 'treino', 1080)], ['treino'])).toHaveLength(1);
});
test('desligar uma área tira só os blocos gerados e pendentes dela', () => {
  const mine = b('focus-1', 'estudo', 900); const later = b('study-main-adiado', 'estudo', 960);
  expect(refreshKinds([b('study-main', 'estudo', 800), mine, later], [], ['estudo', 'revisao'])).toEqual([mine, later]);
});
