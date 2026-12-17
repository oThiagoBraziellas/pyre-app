// Liga os motores ao estado: gera plano inicial, linha do tempo do dia e valores derivados.
import {
  adjustLoad, isDue, macroTargets, nextTemplate, nutrientsOf, readiness, sleepDebt,
} from '@/engines';
import type { Block, FoodPortion, MealOption, Nutrients, WorkoutTemplate } from '@/engines/types';
import { defaultTemplates } from './catalog';
import type { AgendaEvent, DayPlan, PlannedMeal, Profile, Settings } from './models';
import { getState } from './store';
import { MEAL_LIBRARY } from './taco';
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

const scaleOption = (o: MealOption, f: number): MealOption => ({
  ...o, items: o.items.map((i) => ({ ...i, grams: Math.max(10, Math.round((i.grams * f) / 5) * 5) })),
});

// Distribui a meta calórica: café 25%, almoço 30%, lanche 15%, jantar 30%.
export function buildMealPlan(goalKcal: number): PlannedMeal[] {
  const slots: [string, number, keyof typeof MEAL_LIBRARY, number][] = [
    ['cafe', 8 * 60, 'cafe', 0.25], ['almoco', 12 * 60 + 30, 'almoco', 0.3], ['lanche', 16 * 60, 'lanche', 0.15], ['jantar', 20 * 60 + 30, 'jantar', 0.3],
  ];
  const titles: Record<string, string> = { cafe: 'Café da manhã', almoco: 'Almoço', lanche: 'Lanche da tarde', jantar: 'Jantar' };
  return slots.map(([id, timeMin, lib, share]) => {
    const target = goalKcal * share;
    const scaled = MEAL_LIBRARY[lib].map((o) => { const k = nutrientsOf(o.items).kcal || 1; return scaleOption(o, target / k); });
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
    for (const t of defaultTemplates(p.trainingType, p.priorityMuscles)) s.put('templates', t);
  }
  if (settings.goals.kcal && !Object.keys(s.data.mealplan).length) {
    for (const m of buildMealPlan(settings.goals.kcal)) s.put('mealplan', m);
  }
  const date = todayISO();
  if ((preferences.modules.treino || preferences.modules.dieta) && p.weightKg && !s.data.weight[date] && p.bodyKnown !== false) s.put('weight', { id: date, date, kg: p.weightKg });
}

export function computeSleep(settings: Settings, date = todayISO()) {
  const logs = Object.values(getState().data.sleep).map(({ date: d, minutes }) => ({ date: d, minutes }));
  const debt = sleepDebt(logs, settings.sleepGoalMin, date, settings.bedtimeMin, settings.wakeMin);
  return { debt, readiness: readiness(debt) };
}

export function templateForDay(date: string, profile: Profile): { template: WorkoutTemplate | null; isTrainingDay: boolean } {
  const st = getState().data;
  const templates = Object.values(st.templates).sort((a, b) => a.letter.localeCompare(b.letter));
  const history = Object.values(st.sessions).filter((x) => x.endedAt).map((x) => ({ templateId: x.templateId, date: x.date }));
  return nextTemplate(templates, history, profile.trainingDays, date);
}

export function adjustedTemplate(t: WorkoutTemplate, settings: Settings) {
  const { readiness: r } = computeSleep(settings);
  return adjustLoad(t, r);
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
      blocks.push({ id: `train-${template.id}`, kind: 'treino', title: `Treino ${template.letter} — ${template.title}`, subtitle: `${template.exercises.length} exercícios · ~${template.estMin} min`, start: profile.trainingTimeMin, durationMin: template.estMin, fixed: false, status: 'pendente', priority: 4 });
    }
  }
  if (mods.estudos) {
    const due = Object.values(s.data.cards).filter((c) => isDue(c.sm2, Date.now() + 86400000)).length;
    blocks.push({ id: 'study-main', kind: 'estudo', title: 'Estudo · Pomodoro', subtitle: '50 min', start: profile.studyTimeMin, durationMin: 50, fixed: false, status: 'pendente', priority: 3 });
    if (due > 0) blocks.push({ id: 'study-review', kind: 'revisao', title: 'Revisão SM-2', subtitle: `${due} cartões`, start: profile.studyTimeMin + 55, durationMin: 20, fixed: false, status: 'pendente', priority: 3 });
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
