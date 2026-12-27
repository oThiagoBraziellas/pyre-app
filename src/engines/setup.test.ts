import { initialSetup, restoreSetup, routine, stepsOf } from '../state/setup';

describe('configuração inicial', () => {
  it('preserva módulos e calcula sono atravessando a meia-noite', () => {
    const draft = initialSetup(); draft.modules.sono = true;
    draft.modules.treino = false;
    const result = routine({ ...draft, bed: '23:15', wake: '07:45' });
    expect(result.settings?.sleepGoalMin).toBe(510);
    expect(result.settings?.work).toBeNull();
    expect(result.settings?.modules.treino).toBe(false);
  });
  it('meta de sono fica entre 7 e 9 horas mesmo com a noite curta', () => {
    expect(routine({ ...initialSetup(), modules:{...initialSetup().modules,sono:true}, bed: '01:00', wake: '06:00' })).toMatchObject({ inBedMin: 300, settings: { sleepGoalMin: 420 } });
    expect(routine({ ...initialSetup(), modules:{...initialSetup().modules,sono:true}, bed: '21:00', wake: '08:00' }).settings?.sleepGoalMin).toBe(540);
  });
  it('converte uma janela de trabalho válida', () => {
    expect(routine({ ...initialSetup(), modules:{...initialSetup().modules,agenda:true}, workStart: '9:30', workEnd: '18:00' }).settings?.work)
      .toEqual({ start: 570, end: 1080 });
  });
  it.each([{ workEnd: '17:00' }, { workStart: '18:30', workEnd: '09:00' }, { bed: '25:00' }, { wake: '06:60' }, { bed: '06:45' }])(
    'rejeita horários incompletos ou inválidos %p',
    (fields) => expect(routine({ ...initialSetup(), modules:{...initialSetup().modules,agenda:true,sono:true},bed:'22:45',wake:'06:45', ...fields }).error).toBeTruthy(),
  );
});

describe('perguntas do onboarding', () => {
  const base = initialSetup();
  const only = (on: Partial<typeof base.modules>) => ({ treino: false, dieta: false, estudos: false, sono: false, agenda: false, ...on });
  it('guarda o passo pela chave, junto com as respostas', () => {
    expect(restoreSetup(base, { at: 'peso', name: 'Ana', studyAt: '08:30' })).toMatchObject({ at: 'peso', name: 'Ana', studyAt: '08:30' });
  });
  it('não pergunta o nome que a conta já trouxe', () => {
    const known = initialSetup(undefined, undefined, 'Ana');
    expect(stepsOf(known, known, false)[0]).toBe('areas');
    expect(stepsOf(base, base, false)[0]).toBe('nome');
  });
  it('só pergunta o que as áreas escolhidas usam', () => {
    expect(stepsOf({ ...base, name: 'Ana', modules: only({ estudos: true }) }, base, false)).toEqual(['nome', 'areas', 'idade', 'estudo', 'fim']);
  });
  it('mudar uma resposta não tira a pessoa do passo em que ela está', () => {
    const before = { ...base, modules: only({ treino: true }), type: 'musculacao' as const };
    const after = { ...before, type: 'corrida' as const };
    expect(stepsOf(before, base, false)).toContain('lugar');
    expect(stepsOf(after, base, false)).not.toContain('lugar');
    expect(stepsOf(after, base, false)).toContain('dias');
  });
  it('só mostra o caminho quando existe distância até a meta', () => {
    const d = { ...base, modules: only({ dieta: true }), goal: 'perda' as const, height: '170', weight: '80' };
    expect(stepsOf({ ...d, target: '80' }, base, false)).not.toContain('caminho');
    expect(stepsOf({ ...d, target: '74' }, base, false)).toContain('caminho');
    expect(stepsOf({ ...d, height: '' }, base, false)).not.toContain('meta');
  });
});

it('nova conta começa sem áreas, dias, horários ou medidas preenchidos', () => {
  const d=initialSetup();
  expect(Object.values(d.modules).some(Boolean)).toBe(false);
  expect(d.days).toEqual([]);
  for(const v of [d.age,d.height,d.weight,d.target,d.trainAt,d.studyAt,d.wake,d.bed]) expect(v).toBe('');
});
it('mantém o rascunho separado por usuário', () => {
  const {draftKey}=require('../state/setup');
  expect(draftKey('ana')).not.toBe(draftKey('bia'));
});
