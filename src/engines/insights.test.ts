import { studyWeek, taskGroups, weightTrend } from './insights';

test('semana de estudo soma por dia e por matéria', () => {
  const s = (subjectId: string, date: string, minutes: number) => ({ subjectId, date, minutes });
  const r = studyWeek([s('a', '2026-12-21', 25), s('b', '2026-12-21', 50), s('a', '2026-12-22', 10), s('a', '2026-12-10', 999)], ['2026-12-21', '2026-12-22']);
  expect(r.days).toEqual([75, 10]);
  expect(r.subjects).toEqual([{ id: 'b', minutes: 50 }, { id: 'a', minutes: 35 }]);
});

test('tendência do peso usa só os 7 dias até o registro, também na virada do mês', () => {
  const t = weightTrend([{ date: '2026-11-28', kg: 80 }, { date: '2026-12-01', kg: 82 }, { date: '2026-12-05', kg: 81 }]);
  expect(t).toEqual([80, 81, 81.5]);
});

test('tarefas separadas por prazo, sem perder nenhuma', () => {
  const t = (id: string, due?: string, done: string[] = []) => ({ id, kind: 'task' as const, title: id, created: '2026-12-01', done, due });
  const g = taskGroups([t('depois', '2026-12-30'), t('livre'), t('hoje', '2026-12-27'), t('velha', '2026-12-20'), t('feita', '2026-12-20', ['2026-12-26'])], '2026-12-27');
  expect(g.map(([n, l]) => [n, l.map((x) => x.id)])).toEqual([['Atrasadas', ['velha']], ['Hoje', ['hoje']], ['Sem data', ['livre']], ['Depois', ['depois']], ['Concluídas', ['feita']]]);
});
