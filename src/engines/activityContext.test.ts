import { activityFor, activityGroups, widgetPreview } from './activityContext';
import type { Block } from './types';

const event: Block = {
  id: 'ev-1', kind: 'evento', title: 'Daily — Produto', start: 600, durationMin: 30,
  fixed: true, status: 'pendente', priority: 1,
};

test('cada contexto das quatro pranchas é selecionável por nome', () => {
  const names = Object.values(activityGroups).flat();
  expect(new Set(names).size).toBe(32);
  for (const title of names) expect(activityFor({ ...event, title })).toBe(title);
});

test('não troca um almoço por outra refeição nem atribui modalidade sem evidência', () => {
  expect(activityFor({ ...event, kind: 'refeicao', title: 'Jantar' })).toBeUndefined();
  expect(activityFor({ ...event, kind: 'treino', title: 'Treino A — Corrida contínua' })).toBe('Corrida');
  expect(activityFor({ ...event, kind: 'treino', title: 'Treino B — Mobilidade' })).toBeUndefined();
  expect(activityFor({ ...event, title: 'Viagens e despesas' })).toBeUndefined();
  const strength: Block = { ...event, kind: 'treino', title: 'Treino A — Costas' };
  expect(widgetPreview([strength], 600, 'Musculação', true).block).toBe(strength);
});

test('o modo automático conserva a janela de duas horas e a seleção isola a atividade', () => {
  const travel = { ...event, id: 'ev-2', title: 'Viagem a Natal', start: 960 };
  expect(widgetPreview([event, travel], 605)).toMatchObject({ state: 'agora', activity: 'Reunião diária' });
  expect(widgetPreview([event, travel], 630).block).toBeNull();
  expect(widgetPreview([event, travel], 605, 'Viagem').block).toBe(travel);
  expect(widgetPreview([event], 605, 'Natação').block).toBeNull();
  expect(widgetPreview([{ ...event, status: 'feito' }], 605, 'Reunião diária').block).toBeNull();
});
