import type { Profile, Settings, ModuleKey } from './models';
import { hm, parseHM } from './time';

export const MODULES: [ModuleKey, string][] = [
  ['treino', 'Treino'], ['dieta', 'Alimentação'], ['estudos', 'Estudos'], ['sono', 'Sono'], ['agenda', 'Agenda'],
];
export const DRAFT_KEY = 'setup.v4';

export function initialSetup(p?: Profile, settings?: Settings) {
  return {
    version: 4, step: 0,
    name: p?.name ?? '',
    sex: p?.sex ?? 'M' as NonNullable<Profile['sex']>,
    age: p ? String(p.ageYears) : '',
    height: p && p.bodyKnown !== false ? String(p.heightCm) : '',
    weight: p && p.bodyKnown !== false ? String(p.weightKg) : '',
    target: p && p.bodyKnown !== false ? String(p.targetWeightKg) : '',
    goal: p?.goal ?? 'hipertrofia' as NonNullable<Profile['goal']>,
    type: p?.trainingType ?? 'musculacao' as Profile['trainingType'],
    muscles: p?.priorityMuscles ?? [],
    days: p?.trainingDays ?? [1, 2, 5, 6] as Profile['trainingDays'],
    level: p?.level ?? 'moderado' as NonNullable<Profile['level']>,
    restr: p?.otherRestriction ?? (p?.avoid || p?.restrictions === 'Sem restrições' ? '' : p?.restrictions ?? ''),
    avoid: p?.avoid ?? [] as string[],
    place: p?.place ?? 'academia' as NonNullable<Profile['place']>,
    experience: p?.experience ?? 'iniciante' as NonNullable<Profile['experience']>,
    trainAt: hm(p?.trainingTimeMin ?? 1140),
    studyAt: hm(p?.studyTimeMin ?? 1245),
    modules: settings?.modules ?? { treino: true, estudos: true, dieta: true, sono: true, agenda: true },
    bed: hm(settings?.bedtimeMin ?? 1365),
    wake: hm(settings?.wakeMin ?? 405),
    workStart: settings?.work ? hm(settings.work.start) : '',
    workEnd: settings?.work ? hm(settings.work.end) : '',
  };
}

export type Setup = ReturnType<typeof initialSetup>;

/** Rascunho antigo sem treino nem dieta volta às áreas, sem perder respostas. */
export function restoreSetup(defaults: Setup, saved: Partial<Setup>): Setup {
  const draft = { ...defaults, ...saved };
  if (saved.version !== defaults.version && !draft.modules.treino && !draft.modules.dieta && draft.step > 1) draft.step = 1;
  return { ...draft, version: defaults.version };
}

export const validTime = (s: string) => /^(?:[01]?\d|2[0-3]):[0-5]\d$/.test(s.trim());

export function routine(draft: Setup, previous?: Settings) {
  const defaults = initialSetup(undefined, previous);
  const d = {
    ...draft,
    ...(!draft.modules.agenda && { workStart: defaults.workStart, workEnd: defaults.workEnd }),
    ...(!draft.modules.sono && { bed: defaults.bed, wake: defaults.wake }),
  };
  const start = parseHM(d.workStart);
  const end = parseHM(d.workEnd);
  if ((d.workStart || d.workEnd) && (!validTime(d.workStart) || !validTime(d.workEnd) || start! >= end!)) {
    return { error: 'Informe início e fim no mesmo dia ou deixe ambos em branco.' };
  }
  if (!validTime(d.bed) || !validTime(d.wake)) return { error: 'Confira os horários de sono. Use o formato 23:00.' };
  const bedtimeMin = parseHM(d.bed)!;
  const wakeMin = parseHM(d.wake)!;
  const sleepGoalMin = (wakeMin - bedtimeMin + 1440) % 1440;
  if (!sleepGoalMin) return { error: 'Escolha horários diferentes para dormir e acordar.' };
  return { settings: {
    bedtimeMin, wakeMin, sleepGoalMin,
    work: start === null || end === null ? null : { start, end },
    modules: d.modules,
  } };
}
