import { initialSetup, restoreSetup, routine } from '../state/setup';

describe('configuração inicial', () => {
  it('preserva módulos e calcula sono atravessando a meia-noite', () => {
    const draft = initialSetup();
    draft.modules.treino = false;
    const result = routine({ ...draft, bed: '23:15', wake: '07:45' });
    expect(result.settings?.sleepGoalMin).toBe(510);
    expect(result.settings?.work).toBeNull();
    expect(result.settings?.modules.treino).toBe(false);
  });
  it('converte uma janela de trabalho válida', () => {
    expect(routine({ ...initialSetup(), workStart: '9:30', workEnd: '18:00' }).settings?.work)
      .toEqual({ start: 570, end: 1080 });
  });
  it.each([{ workEnd: '17:00' }, { workStart: '18:30', workEnd: '09:00' }, { bed: '25:00' }, { wake: '06:60' }, { bed: '06:45' }])(
    'rejeita horários incompletos ou inválidos %p',
    (fields) => expect(routine({ ...initialSetup(), ...fields }).error).toBeTruthy(),
  );
});

describe('retomada do onboarding', () => {
  const defaults = initialSetup();
  const modules = { ...defaults.modules, treino: false, dieta: false };
  it('reposiciona o rascunho antigo sem apagar respostas', () => {
    expect(restoreSetup(defaults, { modules, step: 9, name: 'Ana', studyAt: '08:30' }))
      .toMatchObject({ step: 1, name: 'Ana', studyAt: '08:30', modules });
  });
  it('mantém a etapa do fluxo curto atual e do fluxo físico anterior', () => {
    expect(restoreSetup(defaults, { ...defaults, modules, step: 3 }).step).toBe(3);
    expect(restoreSetup(defaults, { step: 9 }).step).toBe(9);
  });
});
