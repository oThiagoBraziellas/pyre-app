// Liga os motores ao estado: gera plano inicial, linha do tempo do dia e valores derivados.
import {
  isDue, macroTargets, nextTemplate, nutrientsOf, readiness, sleepStats,
} from '@/engines';
import type { Block, FoodPortion, MealOption, Nutrients, WorkoutTemplate } from '@/engines/types';
import { defaultTemplates, programTemplates, type Program } from './catalog';
import type { AgendaEvent, DayPlan, PlannedMeal, Profile, Settings, SleepEntry } from './models';
import { getState } from './store';
import { allowed, RECIPES, type Slot } from './taco';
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

const mealsFor = (slot: Slot, avoid: string[]) => {
  const base = RECIPES.filter((r) => r.slot === slot && r.base).map(({ id, title, items }) => ({ id, title, items }));
  const ok = base.filter((o) => allowed(o, avoid));
  // shortcut: com muitas restrições juntas pode não sobrar opção; aí entra o cardápio comum para a pessoa editar.
  return ok.length ? ok : base;
};

// Distribui a meta calórica: café 25%, almoço 30%, lanche 15%, jantar 30%.
export function buildMealPlan(goalKcal: number, avoid: string[] = []): PlannedMeal[] {
  const slots: [string, number, Slot, number][] = [
    ['cafe', 8 * 60, 'cafe', 0.25], ['almoco', 12 * 60 + 30, 'almoco', 0.3], ['lanche', 16 * 60, 'lanche', 0.15], ['jantar', 20 * 60 + 30, 'jantar', 0.3],
  ];
  const titles: Record<string, string> = { cafe: 'Café da manhã', almoco: 'Almoço', lanche: 'Lanche da tarde', jantar: 'Jantar' };
  return slots.map(([id, timeMin, lib, share]) => {
    const target = goalKcal * share;
    const scaled = mealsFor(lib, avoid).map((o) => scaleOption(o, target));
    return { id, timeMin, title: titles[id], option: scaled[0], alternatives: scaled.slice(1) };
  });
}

export function seedFromOnboarding(p: Profile, preferences: Pick<Settings, 'modules' | 'work' | 'bedtimeMin' | 'wakeMin' | 'sleepGoalMin'>) {
  const s = getState();
  const defaults = DEFAULT_SETTINGS(p);
  const previous = s.data.settings.main;
  const duration = previous ? previous.training.end - previous.training.start : 120;
  const training = { start: p.trainingTimeMin, end: p.trainingTimeMin + duration };
  const settings = { ...defaults, ...previous, ...preferences, training, goals: previous?.goals.kcal ? previous.goals : defaults.goals };
  s.put('profile', p);
  s.put('settings', settings);
  // Reconfigurar horários não substitui fichas, refeições, pesagens ou blocos já editados.
  if (p.goal && !Object.keys(s.data.templates).length) {
    for (const t of defaultTemplates(p.trainingType, p.priorityMuscles, { place: p.place, experience: p.experience, sex: p.sex })) s.put('templates', t);
  }
  const meals = Object.values(s.data.mealplan);
  // Refeição que passou a ter algo que a pessoa não come é trocada; as outras ficam como estão.
  for (const m of settings.goals.kcal ? buildMealPlan(settings.goals.kcal, p.avoid) : []) {
    const cur = meals.find((x) => x.id === m.id);
    if (!meals.length || (cur && !allowed(cur.option, p.avoid))) s.put('mealplan', cur ? { ...cur, option: m.option, alternatives: m.alternatives } : m);
  }
  const date = todayISO();
  if ((preferences.modules.treino || preferences.modules.dieta) && p.weightKg && !s.data.weight[date] && p.bodyKnown !== false) s.put('weight', { id: date, date, kg: p.weightKg });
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
const trainBlock = (t: WorkoutTemplate) => ({ id: `train-${t.id}`, title: `Treino ${t.letter} · ${t.title}`, subtitle: `${t.exercises.length} exercícios · ~${t.estMin} min`, durationMin: t.estMin });

// Uma noite por data: o registro manual vale mais que o importado (`intake-…`).
export function nightsByDate(sleep: Record<string, SleepEntry>): Map<string, SleepEntry> {
  const out = new Map<string, SleepEntry>();
  for (const n of Object.values(sleep)) if (n.id === n.date || !out.has(n.date)) out.set(n.date, n);
  return out;
}
export function computeSleep(settings: Settings, date = todayISO()) {
  const { sleep, checkins } = getState().data;
  const nights = nightsByDate(sleep);
  const night = nights.get(date);
  return {
    night, stats: sleepStats([...nights.values()], settings.sleepGoalMin, date),
    readiness: readiness({ sleepMin: night?.minutes, energy: checkins[date]?.energy }),
  };
}

export function templateForDay(date: string, profile: Profile): { template: WorkoutTemplate | null; isTrainingDay: boolean } {
  const st = getState().data;
  const templates = Object.values(st.templates).sort((a, b) => a.letter.localeCompare(b.letter));
  const history = Object.values(st.sessions).filter((x) => x.endedAt && st.templates[x.templateId]).map((x) => ({ templateId: x.templateId, date: x.date }));
  return nextTemplate(templates, history, profile.trainingDays, date);
}

export function eventsForDay(date: string, events: AgendaEvent[]): AgendaEvent[] {
  const [y, m, d] = date.split('-').map(Number);
  const start = new Date(y, m - 1, d).getTime();
  const end = start + 86400000;
  const out: AgendaEvent[] = [];
  for (const e of events) {
    if (e.daily) {
      const s0 = new Date(e.start); const len = e.end - e.start;
      const st = new Date(y, m - 1, d, s0.getHours(), s0.getMinutes()).getTime();
      out.push({ ...e, start: st, end: st + len });
    } else if (e.start < end && e.end > start) out.push(e);
  }
  return out.sort((a, b) => a.start - b.start);
}
export const minOfDay = (ms: number) => { const d = new Date(ms); return d.getHours() * 60 + d.getMinutes(); };

// Gera a linha do tempo do dia (uma vez) e a persiste em `blocks`; edições depois são explícitas.
export function ensureDayPlan(date = todayISO()): DayPlan | null {
  const s = getState();
  const existing = s.data.blocks[date];
  if (existing) return existing;
  const profile = s.data.profile.me; const settings = s.data.settings.main;
  if (!profile || !settings) return null;
  const blocks: Block[] = [];
  const mods = settings.modules;
  if (mods.dieta) {
    for (const m of Object.values(s.data.mealplan).sort((a, b) => a.timeMin - b.timeMin)) {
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
    const due = Object.values(s.data.cards).filter((c) => isDue(c, Date.now() + 86400000)).length;
    blocks.push({ id: 'study-main', kind: 'estudo', title: 'Estudo', start: profile.studyTimeMin, durationMin: 50, fixed: false, status: 'pendente', priority: 3 });
    if (due > 0) blocks.push({ id: 'study-review', kind: 'revisao', title: 'Revisar cartões', subtitle: `${due} cartões`, start: profile.studyTimeMin + 55, durationMin: 20, fixed: false, status: 'pendente', priority: 3 });
  }
  if (mods.agenda) {
    for (const e of eventsForDay(date, Object.values(s.data.events))) {
      const st = minOfDay(e.start);
      blocks.push({ id: `ev-${e.id}`, kind: 'evento', title: e.title, subtitle: e.source === 'ical' ? 'iCal externo' : 'Local', start: st, durationMin: Math.max(15, Math.round((e.end - e.start) / 60000)), fixed: true, status: 'pendente', priority: 5 });
    }
  }
  const plan: DayPlan = { id: date, blocks: blocks.sort((a, b) => a.start - b.start) };
  s.put('blocks', plan);
  return plan;
}

export const consumedOn = (date: string): Nutrients => {
  const items: FoodPortion[] = Object.values(getState().data.meals).filter((m) => m.date === date).flatMap((m) => m.items);
  return nutrientsOf(items);
};
export const tomorrow = () => addDays(todayISO(), 1);
export const isTrainingDayOf = (date: string, p: Profile) => p.trainingDays.includes(weekdayOf(date));
