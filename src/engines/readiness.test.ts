import { readiness } from './readiness';

test('sem dado ou noite boa: treino como planejado', () => {
  expect(readiness({}).level).toBe('normal');
  expect(readiness({ sleepMin: 360, energy: 2 }).volumeCutPct).toBe(0);
});
test('um sinal sugere 15%, dois sugerem 30%, com o motivo', () => {
  expect(readiness({ sleepMin: 359 }).volumeCutPct).toBe(15);
  expect(readiness({ energy: 1 }).message).toContain('acordou com cansaço');
  expect(readiness({ sleepMin: 300, energy: 1 })).toMatchObject({ level: 'reduzir', volumeCutPct: 30 });
});
