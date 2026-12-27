import type { Profile, Settings, ModuleKey } from './models';
import { hm, parseHM } from './time';

export const MODULES: [ModuleKey, string][] = [
  ['treino', 'Treino'], ['dieta', 'Alimentação'], ['estudos', 'Estudos'], ['sono', 'Sono'], ['agenda', 'Agenda'],
];
export const draftKey = (userId: string) => 'setup.v6.' + userId;

export function initialSetup(p?: Profile, settings?: Settings, name = '') {
  return {
    version: 5, at: '', seen: [] as string[],
    name: p?.name ?? name,
    sex: p?.sex ?? 'M' as NonNullable<Profile['sex']>,
    age: p ? String(p.ageYears) : '',
    height: p && p.bodyKnown !== false ? String(p.heightCm) : '',
    weight: p && p.bodyKnown !== false ? String(p.weightKg) : '',
    target: p && p.bodyKnown !== false ? String(p.targetWeightKg) : '',
    goal: p?.goal ?? 'hipertrofia' as NonNullable<Profile['goal']>,
    type: p?.trainingType ?? 'musculacao' as Profile['trainingType'],
    muscles: p?.priorityMuscles ?? [],
    days: p?.trainingDays ?? [] as Profile['trainingDays'],
    level: p?.level ?? 'moderado' as NonNullable<Profile['level']>,
    restr: p?.otherRestriction ?? (p?.avoid || p?.restrictions === 'Sem restrições' ? '' : p?.restrictions ?? ''),
    avoid: p?.avoid ?? [] as string[],
    place: p?.place ?? 'academia' as NonNullable<Profile['place']>,
    experience: p?.experience ?? 'iniciante' as NonNullable<Profile['experience']>,
    trainAt: p?.trainingTimeMin == null ? '' : hm(p?.trainingTimeMin),
    studyAt: p?.studyTimeMin == null ? '' : hm(p?.studyTimeMin),
    modules: settings?.modules ?? { treino: false, estudos: false, dieta: false, sono: false, agenda: false },
    bed: settings?.bedtimeMin == null ? '' : hm(settings?.bedtimeMin),
    wake: settings?.wakeMin == null ? '' : hm(settings?.wakeMin),
    workStart: settings?.work ? hm(settings.work.start) : '',
    workEnd: settings?.work ? hm(settings.work.end) : '',
  };
}

export type Setup = ReturnType<typeof initialSetup>;

const ORDER = ['nome', 'areas', 'objetivo', 'treino', 'experiencia', 'lugar', 'musculos', 'dias', 'sexo', 'idade', 'altura', 'peso', 'meta', 'caminho', 'movimento', 'comida', 'sono', 'estudo', 'trabalho', 'fim'] as const;
export type StepKey = (typeof ORDER)[number];

/** Perguntas que valem para estas respostas, em ordem. O passo é guardado pela chave: mudar uma resposta não desloca as outras. */
export function stepsOf(d: Setup, initial: Setup, editing: boolean): StepKey[] {
  const { treino, dieta, sono, estudos, agenda } = d.modules;
  const physical = treino || dieta;
  const goal = physical && !!d.height && !!d.weight && d.goal !== 'manutencao';
  const on: Partial<Record<StepKey, boolean>> = {
    nome: editing || !initial.name.trim(), // quem acabou de criar a conta já disse o nome
    objetivo: physical, treino, experiencia: treino, lugar: treino && d.type === 'musculacao', musculos: treino && d.type === 'musculacao', dias: treino,
    sexo: physical, altura: physical, peso: physical, meta: goal, caminho: goal && !!d.target && d.target !== d.weight, movimento: physical, comida: dieta, sono, estudo: estudos, trabalho: agenda,
  };
  return ORDER.filter((k) => on[k] !== false);
}

const ONLY = {
  treino: ['objetivo', 'treino', 'experiencia', 'lugar', 'musculos', 'dias'],
  dieta: ['objetivo', 'sexo', 'altura', 'peso', 'meta', 'movimento', 'comida'],
} satisfies Record<string, StepKey[]>;
export type AreaSetup = keyof typeof ONLY;
/** Ligar uma área depois pergunta só o que ela usa e ainda falta. */
export const stepsFor = (area: AreaSetup, d: Setup, initial: Setup, known: { goal: boolean; sex: boolean }): StepKey[] =>
  stepsOf(d, initial, true).filter((k) => (ONLY[area] as StepKey[]).includes(k) && !(k === 'objetivo' && known.goal) && !(k === 'sexo' && known.sex));

/** Rascunho salvo por cima dos valores atuais. */
export function restoreSetup(defaults: Setup, saved: Partial<Setup>): Setup {
  return { ...defaults, ...saved, version: defaults.version };
}

export const validTime = (s: string) => /^(?:[01]?\d|2[0-3]):[0-5]\d$/.test(s.trim());

export function routine(draft: Setup, previous?: Settings) {
  const defaults = initialSetup(undefined, previous);
  const d = {
    ...draft,
    ...(!draft.modules.agenda && { workStart: defaults.workStart, workEnd: defaults.workEnd }),
    ...(!draft.modules.sono && { bed: defaults.bed || '22:45', wake: defaults.wake || '06:45' }),
  };
  const start = parseHM(d.workStart);
  const end = parseHM(d.workEnd);
  if ((d.workStart || d.workEnd) && (!validTime(d.workStart) || !validTime(d.workEnd) || start! >= end!)) {
    return { error: 'Informe início e fim no mesmo dia ou deixe ambos em branco.' };
  }
  if (!validTime(d.bed) || !validTime(d.wake)) return { error: 'Confira os horários de sono. Use o formato 23:00.' };
  const bedtimeMin = parseHM(d.bed)!;
  const wakeMin = parseHM(d.wake)!;
  const inBedMin = (wakeMin - bedtimeMin + 1440) % 1440;
  if (!inBedMin) return { error: 'Escolha horários diferentes para dormir e acordar.' };
  return { inBedMin, settings: {
    bedtimeMin, wakeMin, sleepGoalMin: Math.min(540, Math.max(420, inBedMin)), // referência para adultos: 7 a 9 horas
    work: start === null || end === null ? null : { start, end },
    modules: d.modules,
  } };
}
