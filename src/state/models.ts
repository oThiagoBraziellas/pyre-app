import type {
  ActivityLevel, Block, CalEvent, FoodPortion, Goal, MacroTargets, MealOption, SessionMetrics, SetLog, Sex,
  SleepLog, Sm2Card, Weekday, WorkoutTemplate,
} from '@/engines/types';
import type { Memory } from '@/engines/memory';
import type { Decision, Feeling } from '@/engines/brain';
import type { Effort } from '@/engines/overload';
import type { GpsPoint, RunMetrics } from '@/engines/run';

export type TrainingType = 'musculacao' | 'corrida' | 'esportes';
export type ModuleKey = 'treino' | 'dieta' | 'estudos' | 'sono' | 'agenda';

export interface Profile {
  id: 'me'; name: string; sex?: Sex; weightKg?: number; heightCm?: number; ageYears: number;
  place?: 'academia' | 'casa'; experience?: 'iniciante' | 'intermediario' | 'avancado'; /** alimentos que não entram no cardápio */ avoid?: string[]; otherRestriction?: string;
  /** false quando o usuário não informou peso ou altura (metas aproximadas). */
  bodyKnown?: boolean;
  targetWeightKg?: number; goal?: Goal; level?: ActivityLevel; trainingType: TrainingType;
  priorityMuscles: string[]; trainingDays: Weekday[]; restrictions: string; trainingTimeMin: number; studyTimeMin: number;
}

export interface Settings {
  mealGapMin?: number;
  id: 'main';
  reduceMotion?: boolean; haptics?: boolean; highContrast?: boolean;
  /** Lembretes diários no celular; desligados até a pessoa ligar. */
  reminders?: Partial<Record<'sono' | 'estudo' | 'agua' | 'treino', boolean>>;
  constancia?: { enabled: boolean; pauses?: { from: string; until?: string }[] };
  /** treinos curtos até este dia (semana de provas, viagem) */ focusUntil?: string;
  /** o cérebro sugere; desligado, só mostra o plano */ brain?: boolean;
  /** cartões do Início, na ordem que a pessoa escolheu; vazio usa a ordem do PYRE */ cards?: string[];
  /** desafios que a pessoa começou, com o primeiro dia */ challenges?: { id: string; from: string }[];
  modules: Record<ModuleKey, boolean>;
  work: { start: number; end: number } | null;
  /** áreas escolhidas para a barra, em ordem */ tabs?: string[];
  /** dias de trabalho ou aula; ausente vale todos */ workDays?: Weekday[];
  /** exceção por data, sem mudar a rotina habitual */ dayWork?: Record<string, { start: number; end: number } | null>;
  /** só o identificador do link emitido, para revogar; o endereço nunca é guardado */ links?: Partial<Record<'widget-now' | 'sleep-intake', { id: string; at: number }>>;
  training: { start: number; end: number };
  bedtimeMin: number; wakeMin: number; sleepGoalMin: number;
  goals: MacroTargets; pushCap: number; aiDailyLimit: number;
  icalUrl: string | null; icalEnabled: boolean; icalLastSync: number | null;
}

export interface Session {
  id: string; templateId: string; date: string; startedAt: number; endedAt: number | null;
  /** nome da ficha no dia, para o histórico não mudar se ela for trocada */ title?: string;
  sets: (SetLog & { setIndex: number; restSec: number; effort?: Effort; /** grupo de séries combinadas */ pair?: string })[]; metrics: SessionMetrics | null; adjusted: boolean;
}

export interface PlannedMeal { id: string; timeMin: number; title: string; option: MealOption; alternatives: MealOption[] }
export interface MealLog { id: string; date: string; mealId: string | null; title: string; items: FoodPortion[]; at: number }
export interface WaterLog { id: string; date: string; ml: number }

export interface Subject { id: string; name: string; weight: number; progress: number }
export interface Card { id: string; subjectId: string; front: string; back: string; memory?: Memory; /** só em cartões antigos */ sm2?: Sm2Card }
export interface StudySession { id: string; subjectId: string; date: string; minutes: number }

export interface SleepEntry extends SleepLog { id: string; bed?: number; wake?: number }
export type Checkin = Feeling; // id é YYYY-MM-DD
export interface Run { id: string; date: string; startedAt: number; endedAt: number; goalKm: number | null; metrics: RunMetrics; points: GpsPoint[]; /** anotada pela pessoa, sem GPS */ manual?: boolean }
export interface WeightEntry { id: string; date: string; kg: number }

export interface AgendaEvent extends CalEvent { id: string; source: 'ical' | 'local' | 'pyre'; daily?: boolean; cycle?: import('../engines/schedule').Cycle; /** dias em que a série não acontece; a data é a do início */ skip?: string[] }
export interface DayPlan { id: string /* YYYY-MM-DD */; blocks: Block[]; /** versão aceita para o treino deste dia */ variant?: { kind: 'leve'; cut: 15 | 30 } | { kind: 'curta'; minutes: number } }
export interface Favorite { id: string /* food id */ }

export interface SavedMeal { id: string; title: string; items: FoodPortion[] }
export interface Measure { id: string /* YYYY-MM-DD */; date: string; cm: Partial<Record<'cintura' | 'quadril' | 'peito' | 'braco' | 'coxa' | 'panturrilha', number>> }
export interface FastLog { id: string; startedAt: number; endedAt: number | null; goalH: number }
export interface Supplement { id: string; name: string; dose: string; done: string[] }

export interface Routine { id: string; kind: 'task' | 'habit'; title: string; created: string; done: string[]; due?: string; paused?: boolean }
export interface Collections {
  routines: Routine; profile: Profile; settings: Settings; templates: WorkoutTemplate; sessions: Session; mealplan: PlannedMeal;
  meals: MealLog; water: WaterLog; subjects: Subject; cards: Card; study_sessions: StudySession;
  sleep: SleepEntry; weight: WeightEntry; events: AgendaEvent; blocks: DayPlan; favorites: Favorite; checkins: Checkin; runs: Run;
  saved_meals: SavedMeal; measures: Measure; fasts: FastLog; supplements: Supplement; decisions: Decision;
}
export type CollectionName = keyof Collections;
export const COLLECTIONS: CollectionName[] = [
  'routines', 'profile', 'settings', 'templates', 'sessions', 'mealplan', 'meals', 'water', 'subjects', 'cards',
  'study_sessions', 'sleep', 'weight', 'events', 'blocks', 'favorites', 'checkins', 'runs', 'saved_meals', 'measures', 'fasts', 'supplements', 'decisions',
];
