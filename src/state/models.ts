import type {
  ActivityLevel, Block, CalEvent, FoodPortion, Goal, MacroTargets, MealOption, SessionMetrics, SetLog, Sex,
  SleepLog, Sm2Card, Weekday, WorkoutTemplate,
} from '@/engines/types';

export type TrainingType = 'musculacao' | 'corrida' | 'esportes';
export type ModuleKey = 'treino' | 'dieta' | 'estudos' | 'sono' | 'agenda';

export interface Profile {
  id: 'me'; name: string; sex?: Sex; weightKg?: number; heightCm?: number; ageYears: number;
  /** false quando o usuário não informou peso ou altura (metas aproximadas). */
  bodyKnown?: boolean;
  targetWeightKg?: number; goal?: Goal; level?: ActivityLevel; trainingType: TrainingType;
  priorityMuscles: string[]; trainingDays: Weekday[]; restrictions: string; trainingTimeMin: number; studyTimeMin: number;
}

export interface Settings {
  id: 'main';
  reduceMotion?: boolean;
  haptics?: boolean;
  highContrast?: boolean;
  constancia?: { enabled: boolean; pauses?: { from: string; until?: string }[] };
  modules: Record<ModuleKey, boolean>;
  work: { start: number; end: number } | null;
  training: { start: number; end: number };
  bedtimeMin: number; wakeMin: number; sleepGoalMin: number;
  goals: MacroTargets; pushCap: number; aiDailyLimit: number;
  icalUrl: string | null; icalEnabled: boolean; icalLastSync: number | null;
}

export interface Session {
  id: string; templateId: string; date: string; startedAt: number; endedAt: number | null;
  sets: (SetLog & { setIndex: number; restSec: number })[]; metrics: SessionMetrics | null; adjusted: boolean;
}

export interface PlannedMeal { id: string; timeMin: number; title: string; option: MealOption; alternatives: MealOption[] }
export interface MealLog { id: string; date: string; mealId: string | null; title: string; items: FoodPortion[]; at: number }
export interface WaterLog { id: string; date: string; ml: number }

export interface Subject { id: string; name: string; weight: number; progress: number }
export interface Card { id: string; subjectId: string; front: string; back: string; sm2: Sm2Card }
export interface StudySession { id: string; subjectId: string; date: string; minutes: number }

export interface SleepEntry extends SleepLog { id: string }
export interface WeightEntry { id: string; date: string; kg: number }

export interface AgendaEvent extends CalEvent { id: string; source: 'ical' | 'local' | 'pyre'; daily?: boolean }
export interface DayPlan { id: string /* YYYY-MM-DD */; blocks: Block[]; loadAdjusted?: boolean }
export interface Favorite { id: string /* food id */ }

export interface Routine { id: string; kind: 'task' | 'habit'; title: string; created: string; done: string[]; due?: string; paused?: boolean }
export interface Collections {
  routines: Routine; profile: Profile; settings: Settings; templates: WorkoutTemplate; sessions: Session; mealplan: PlannedMeal;
  meals: MealLog; water: WaterLog; subjects: Subject; cards: Card; study_sessions: StudySession;
  sleep: SleepEntry; weight: WeightEntry; events: AgendaEvent; blocks: DayPlan; favorites: Favorite;
}
export type CollectionName = keyof Collections;
export const COLLECTIONS: CollectionName[] = [
  'routines', 'profile', 'settings', 'templates', 'sessions', 'mealplan', 'meals', 'water', 'subjects', 'cards',
  'study_sessions', 'sleep', 'weight', 'events', 'blocks', 'favorites',
];
