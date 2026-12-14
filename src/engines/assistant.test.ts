import { answer, permission, type Context } from './assistant';
import { defaultTemplates } from '../state/catalog';
import type { Block } from './types';

const date = '2026-12-14';
const workout = defaultTemplates('musculacao', [])[0];
const block: Block = { id: 'train-' + workout.id, start: 900, kind: 'treino', status: 'pendente', title: 'Treino A', fixed: false, priority: 4, durationMin: workout.estMin };
function context(): Context {
  return { date, minute: 700, data: {
    blocks: { [date]: { id: date, blocks: [block] } }, templates: { [workout.id]: workout },
    settings: { main: {
      id: 'main', modules: { agenda: true, treino: true, dieta: true, sono: true, estudos: true },
      work: { start: 540, end: 780 }, training: { start: 900, end: 1020 }, bedtimeMin: 1320, wakeMin: 420, sleepGoalMin: 480,
      goals: { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0, waterMl: 0 }, pushCap: 4, aiDailyLimit: 5, icalUrl: null, icalEnabled: false, icalLastSync: null,
    } },
    sessions: {}, sleep: {}, meals: {}, study_sessions: {},
  } };
}

test('refeição usa alimentos e pesos editáveis da TACO, sem salvar automaticamente', () => {
  const p = answer('Comi dois ovos, um pão francês e tomei café.', context()).proposal;
  if (p?.kind !== 'meal') throw Error('Sem refeição');
  expect(p.items.map(i => i.grams)).toEqual([100, 50, 100]);
  expect(p.items[2].food.name).toContain('infusão');
  expect(permission('Autônomo', p)).toBe('confirm');
  expect(answer('Comi dois ovos e xyzabc.', context()).proposal).toBeUndefined();
});
test('ficha é reduzida por tempo sem alterar o plano', () => {
  const c = context();
  const before = JSON.stringify(c);
  const response = answer('Hoje só tenho 40 minutos para treinar.', c);
  expect(response.text).toContain(workout.exercises[0].name);
  expect(response.text).not.toContain(workout.exercises[workout.exercises.length - 1].name);
  expect(JSON.stringify(c)).toBe(before);
});
test('prova usa a primeira janela livre depois do trabalho', () => {
  const p = answer('Tenho uma prova de cálculo na sexta-feira.', context()).proposal;
  expect(p).toMatchObject({ kind: 'focus', block: { start: 780, title: 'Revisão de cálculo', durationMin: 25 } });
});
test('não cria dados de recuperação na ausência de registros', () => {
  const c = context();
  const ask = () => answer('Dormi mal e estou muito cansado.', c);
  expect(ask().route).toBe('/sono');
  c.data.sleep.a = { id: 'a', date, minutes: 380 };
  expect(ask().text).toContain('6h 20m');
});
test('reunião identifica sobreposição e mostra proposta sem executar', () => {
  const reply = answer('Reorganize meu dia porque surgiu uma reunião às 15h.', context());
  expect(reply.text).toContain('Treino A · 15:00 →');
  expect(reply.proposal).toBeUndefined();
  expect(answer('Reunião às 15:99', context()).text).toContain('futuro');
});
test('período ignora amostras antigas, futuras e conta dias distintos', () => {
  const c = context();
  const query = 'Como foi minha evolução nos últimos 30 dias?';
  expect(answer(query, c).bars).toEqual([]);
  [date, date, '2026-11-15', '2026-11-14', '2026-12-15'].forEach((day, i) => {
    c.data.sleep[i] = { id: String(i), date: day, minutes: 400 };
  });
  expect(answer(query, c).bars).toEqual([{ label: 'Sono', value: 2 / 30 }]);
  c.data.settings.main.modules.sono = false;
  expect(answer(query, c).bars).toEqual([]);
});
test('apenas comando explícito de água e permissão granular autorizam registro direto', () => {
  const p = answer('Bebi 250 ml de água.', context()).proposal!;
  expect(p).toEqual({ kind: 'water', ml: 250 });
  expect(permission('Analista', p)).toBe('read');
  expect(permission('Copiloto', p)).toBe('confirm');
  expect(permission('Autônomo', p)).toBe('auto');
  for (const message of ['Não bebi 250 ml de água', 'Bebi 0 ml de água', 'Bebi 250 ml de água?', 'Bebi 250 ml de água ontem']) {
    expect(answer(message, context()).proposal?.kind).not.toBe('water');
  }
});
