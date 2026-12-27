// Liga os motores ao estado: gera plano inicial, linha do tempo do dia e valores derivados.
import {
  isDue, macroTargets, nextTemplate, nutrientsOf, shorten, adjustLoad, sleepStats,
} from '@/engines';
import { balanceMeals } from '../engines/mealBalance';
import { onePerDate } from '@/engines/health';
import type { Block, FoodPortion, MealOption, Nutrients, WorkoutTemplate } from '@/engines/types';
import { defaultTemplates, estimateMinutes, programTemplates, type Program } from './catalog';
import type { DayPlan, PlannedMeal, Profile, Settings, SleepEntry } from './models';
import { getState, saveAll } from './store';
import { allowed, compatibleMeals, optionsForSlot, type Slot } from './taco';
import { addDays, todayISO, weekdayOf } from './time';

export const DEFAULT_SETTINGS = (p: Profile): Settings => ({
  id: 'main',
  modules: { treino: true, dieta: true, estudos: true, sono: true, agenda: true },
  work: { start: 9 * 60, end: 18 * 60 },
  training: { start: p.trainingTimeMin, end: p.trainingTimeMin + 120 },
  bedtimeMin: 22 * 60 + 45, wakeMin: 6 * 60 + 45, sleepGoalMin: 8 * 60,
  goals: p.sex && p.weightKg && p.heightCm && p.level && p.goal
    ? macroTargets({ sex: p.sex, weightKg: p.weightKg, heightCm: p.heightCm, ageYears: p.ageYears }, p.level, p.goal)
    : { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0, waterMl: 0 },
  pushCap: 4, aiDailyLimit: 5, icalUrl: null, icalEnabled: false, icalLastSync: null,
});

// Carne, frango e peixe crescem menos que o resto do prato; os outros alimentos completam a energia da refeição.
const lean = (i: FoodPortion) => i.food.proteinG * 4 > i.food.kcal / 2;
const scaleOption = (o: MealOption, target: number): MealOption => {
  const leanF = Math.sqrt(target / (nutrientsOf(o.items).kcal || 1));
  const restF = Math.max(0.5, (target - leanF * nutrientsOf(o.items.filter(lean)).kcal) / (nutrientsOf(o.items.filter((i) => !lean(i))).kcal || 1));
  return { ...o, items: o.items.map((i) => ({ ...i, grams: Math.max(10, Math.round((i.grams * (lean(i) ? leanF : restF)) / 5) * 5) })) };
};

// Distribui a meta calórica: café 25%, almoço 30%, lanche 15%, jantar 30%.
export function buildMealPlan(goalKcal: number, avoid: string[] = []): PlannedMeal[] {
  const slots: [string, number, Slot, number][] = [
    ['cafe', 8 * 60, 'cafe', 0.25], ['almoco', 12 * 60 + 30, 'almoco', 0.3], ['lanche', 16 * 60, 'lanche', 0.15], ['jantar', 20 * 60 + 30, 'jantar', 0.3],
  ];
  const titles: Record<string, string> = { cafe: 'Café da manhã', almoco: 'Almoço', lanche: 'Lanche da tarde', jantar: 'Jantar' };
  return slots.flatMap(([id, timeMin, lib, share]) => {
    const target = goalKcal * share;
    const scaled = optionsForSlot(lib, avoid).map((o) => scaleOption(o, target));
    return scaled.length ? [{ id, timeMin, title: titles[id], option: scaled[0], alternatives: scaled.slice(1) }] : [];
  });
}

/** Meta nova muda as porções e respeita o prato que a pessoa já escolheu. */
export function resizeMealPlan(current: PlannedMeal[], goalKcal: number, avoid: string[] = []): PlannedMeal[] {
  return buildMealPlan(goalKcal, avoid).map((m) => {
    const cur = current.find((x) => x.id === m.id);
    if (!cur || !allowed(cur.option, avoid)) return m;
    return { ...m, timeMin: cur.timeMin, title: cur.title, option: scaleOption(cur.option, nutrientsOf(m.option.items).kcal), alternatives: [m.option, ...m.alternatives].filter((o) => o.id !== cur.option.id) };
  });
}

/** Troca só a refeição que passou a ter algo que a pessoa não come; as outras ficam como estão. */
export function mealsFor(current: PlannedMeal[], goalKcal: number, avoid: string[] = []): PlannedMeal[] {
  return buildMealPlan(goalKcal, avoid).map((m) => {
    const cur = current.find((x) => x.id === m.id);
    if (!cur) return m;
    const option = allowed(cur.option, avoid) ? cur.option : m.option;
    return { ...cur, option, alternatives: [m.option, ...m.alternatives].filter((o) => o.id !== option.id) };
  });
}

/** Grava a primeira configuração, ou os dados de uma área recém-ligada, de uma vez só. */
export async function seedFromOnboarding(p: Profile, preferences: Pick<Settings, 'modules' | 'work' | 'bedtimeMin' | 'wakeMin' | 'sleepGoalMin'>) {
  const s = getState();
  const defaults = DEFAULT_SETTINGS(p);
  const previous = s.data.settings.main;
  const duration = previous ? previous.training.end - previous.training.start : 120;
  const training = { start: p.trainingTimeMin, end: p.trainingTimeMin + duration };
  const settings = { ...defaults, ...previous, ...preferences, training, goals: previous?.goals.kcal ? previous.goals : defaults.goals };
  const docs: Parameters<typeof saveAll>[0] = [{ c: 'profile', item: p }, { c: 'settings', item: settings }];
  // Reconfigurar horários não substitui fichas, refeições, pesagens ou blocos já editados.
  if (p.goal && !Object.keys(s.data.templates).length) {
    for (const t of defaultTemplates(p.trainingType, p.priorityMuscles, { place: p.place, experience: p.experience, sex: p.sex })) docs.push({ c: 'templates', item: t });
  }
  const meals = Object.values(s.data.mealplan);
  const next = settings.goals.kcal ? mealsFor(meals, settings.goals.kcal, p.avoid) : [];
  for (const item of meals.length ? next : balanceMeals(next, settings.goals)) docs.push({ c: 'mealplan', item });
  const date = todayISO();
  if ((preferences.modules.treino || preferences.modules.dieta) && p.weightKg && !onePerDate(Object.values(s.data.weight)).has(date) && p.bodyKnown !== false) docs.push({ c: 'weight', item: { id: date, date, kg: p.weightKg } });
  await saveAll(docs);
}

/** Troca as fichas atuais pelas do programa. Devolve como desfazer. */
export function adoptProgram(program: Program): () => void {
  const s = getState();
  const old = Object.values(s.data.templates); const date = todayISO(); const plan = s.data.blocks[date];
  const p = s.data.profile.me;
  const stamp = Date.now().toString(36);
  const fresh = programTemplates(program, { priority: p?.priorityMuscles, experience: p?.experience, sex: p?.sex }).map((t) => ({ ...t, id: `${t.id}-${stamp}` }));
  for (const t of old) s.remove('templates', t.id);
  for (const t of fresh) s.put('templates', t);
  refreshTrainBlock(date);
  return () => {
    const now = getState();
    for (const t of fresh) now.remove('templates', t.id);
    for (const t of old) now.put('templates', t);
    if (plan) now.put('blocks', plan);
  };
}
/** Depois de trocar as fichas, o treino de hoje ainda pendente passa a ser o da nova rotação. */
function refreshTrainBlock(date: string) {
  const s = getState(); const plan = s.data.blocks[date]; const p = s.data.profile.me;
  const template = p && templateForDay(date, p).template;
  if (!plan || !template) return;
  s.put('blocks', { ...plan, blocks: plan.blocks.map((b) => b.kind === 'treino' && b.status === 'pendente' ? { ...b, ...trainBlock(template) } : b) });
}
export const trainBlock = (t: WorkoutTemplate) => ({ id: `train-${t.id}`, title: `Treino ${t.letter} · ${t.title}`, subtitle: `${t.exercises.length} exercícios`, durationMin: t.estMin });

// Uma noite por data: o registro manual vale mais que o importado (`intake-…`).
export const nightsByDate = (sleep: Record<string, SleepEntry>) => onePerDate(Object.values(sleep));
export function computeSleep(settings: Settings, date = todayISO()) {
  const { sleep } = getState().data;
  const nights = nightsByDate(sleep);
  const night = nights.get(date);
  return {
    night, stats: sleepStats([...nights.values()], settings.sleepGoalMin, date),
  };
}

/** A ficha na versão que a pessoa aceitou para hoje. */
export const versionOf = (t: WorkoutTemplate, v: DayPlan['variant']): WorkoutTemplate =>
  !v ? t : v.kind === 'leve' ? adjustLoad(t, v.cut).template : shorten(t, v.minutes, estimateMinutes);

export function templateForDay(date: string, profile: Profile): { template: WorkoutTemplate | null; isTrainingDay: boolean } {
  const st = getState().data;
  const templates = Object.values(st.templates).sort((a, b) => a.letter.localeCompare(b.letter));
  const history = Object.values(st.sessions).filter((x) => x.endedAt && st.templates[x.templateId]).map((x) => ({ templateId: x.templateId, date: x.date }));
  return nextTemplate(templates, history, profile.trainingDays, date);
}

export { eventsForDay, minOfDay } from '../engines/schedule';
import { eventsForDay, localTime } from '../engines/schedule';

// Gera a linha do tempo do dia (uma vez) e a persiste em `blocks`; edições depois são explícitas.
function eventBlocks(date: string): Block[] {
  const { data } = getState();
  if (!data.settings.main?.modules.agenda) return [];
  return eventsForDay(date, Object.values(data.events)).map((e) => ({
    id: `ev-${e.id}${e.continued ? ":carry" : ""}`, kind: 'evento', title: e.title, subtitle: e.source === 'ical' ? 'iCal externo' : e.continued ? 'Desde ontem' : 'Local', start: e.fromMin,
    durationMin: Math.max(1, e.toMin - e.fromMin), fixed: true, status: 'pendente', priority: 5,
  }));
}

/** Compromisso criado, mudado ou apagado depois de o plano nascer: só ele muda, o resto do dia fica como a pessoa deixou. */
function withEvents(plan: DayPlan): DayPlan {
  const old = new Map(plan.blocks.filter((b) => b.kind === 'evento').map((b) => [b.id, b]));
  const now = eventBlocks(plan.id);
  const same = now.length === old.size && now.every((e) => { const b = old.get(e.id); return b && b.title === e.title && b.subtitle === e.subtitle && b.start === e.start && b.durationMin === e.durationMin; });
  if (same) return plan;
  return { ...plan, blocks: [...plan.blocks.filter((b) => b.kind !== 'evento'), ...now.map((e) => ({ ...e, status: old.get(e.id)?.status ?? e.status }))].sort((a, b) => a.start - b.start) };
}

export function ensureDayPlan(date = todayISO()): DayPlan | null {
  const plan = previewDayPlan(date);
  const s = getState();
  if (plan && plan !== s.data.blocks[date]) s.put('blocks', plan);
  return plan;
}

export function previewDayPlan(date: string): DayPlan | null {
  const { data } = getState();
  const existing = data.blocks[date];
  return existing ? withEvents(existing) : freshPlan(date, data);
}

/** O dia montado só com a rotina habitual, sem olhar o plano já gravado. */
export function freshPlan(date: string, data: ReturnType<typeof getState>['data']): DayPlan | null {
  const s = { data };
  const profile = s.data.profile.me; const settings = s.data.settings.main;
  if (!profile || !settings) return null;
  const blocks: Block[] = [];
  const mods = settings.modules;
  if (mods.dieta) {
    for (const m of compatibleMeals(Object.values(s.data.mealplan), profile.avoid).sort((a, b) => a.timeMin - b.timeMin)) {
      blocks.push({ id: `meal-${m.id}`, kind: 'refeicao', title: m.title, subtitle: `${Math.round(nutrientsOf(m.option.items).kcal)} kcal`, start: m.timeMin, durationMin: 30, fixed: false, status: 'pendente', priority: 2 });
    }
  }
  if (mods.treino) {
    const { template, isTrainingDay } = templateForDay(date, profile);
    if (template && isTrainingDay) {
      blocks.push({ ...trainBlock(template), kind: 'treino', start: profile.trainingTimeMin, fixed: false, status: 'pendente', priority: 4 });
    }
  }
  if (mods.estudos) {
    const due = Object.values(s.data.cards).filter((c) => isDue(c, localTime(date, 1440) - 1)).length;
    blocks.push({ id: 'study-main', kind: 'estudo', title: 'Estudo', start: profile.studyTimeMin, durationMin: 50, fixed: false, status: 'pendente', priority: 3 });
    if (due > 0) blocks.push({ id: 'study-review', kind: 'revisao', title: 'Revisar cartões', subtitle: `${due} cartões`, start: profile.studyTimeMin + 55, durationMin: 20, fixed: false, status: 'pendente', priority: 3 });
  }
  blocks.push(...eventBlocks(date));
  const plan: DayPlan = { id: date, blocks: blocks.sort((a, b) => a.start - b.start) };
  return plan;
}

export const consumedOn = (date: string): Nutrients => {
  const items: FoodPortion[] = Object.values(getState().data.meals).filter((m) => m.date === date).flatMap((m) => m.items);
  return nutrientsOf(items);
};
export const tomorrow = () => addDays(todayISO(), 1);
export const isTrainingDayOf = (date: string, p: Profile) => p.trainingDays.includes(weekdayOf(date));
