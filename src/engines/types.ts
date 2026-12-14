// Contrato compartilhado dos motores determinísticos do PYRE.
// Regras: funções puras, sem I/O, sem Date.now() — `now` (ISO ou epoch ms) e fuso sempre injetados.
// Horários do dia são minutos desde 00:00 (0..1439). Datas de dia: 'YYYY-MM-DD'.

export type Sex = 'M' | 'F';
export type Goal = 'hipertrofia' | 'perda' | 'manutencao' | 'performance';
export type ActivityLevel = 'sedentario' | 'leve' | 'moderado' | 'alto' | 'atleta';
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = domingo

export interface Body { sex: Sex; weightKg: number; heightCm: number; ageYears: number }

export interface MacroTargets { kcal: number; proteinG: number; carbsG: number; fatG: number; waterMl: number }

export interface WeightPoint { week: number; weightKg: number }

export interface SleepLog { date: string; minutes: number } // noite que termina em `date`
export interface SleepDebt {
  debtMin: number;          // positivo = dívida (minutos abaixo da meta, média 7d * 7 limitada) — ver sleepDebt.ts
  avg7dMin: number;
  goalMin: number;
  recoveryMinIfBedAt: number; // minutos recuperados ao dormir no alvo hoje
}
export type ReadinessLevel = 'normal' | 'reduzir' | 'descanso';
export interface Readiness { level: ReadinessLevel; volumeCutPct: number; message: string }

export interface PlannedSet { weightKg: number | null; reps: number; restSec: number }
export interface PlanExercise {
  id: string; name: string; muscle: string; compound: boolean;
  sets: PlannedSet[]; mannequinKey?: string; repsLabel?: string; // ex.: '8-10', 'PC'
}
export interface WorkoutTemplate { id: string; letter: 'A' | 'B' | 'C' | 'D'; title: string; muscles: string[]; exercises: PlanExercise[]; estMin: number }

export interface LoadChange { exerciseId: string; name: string; field: 'sets' | 'weightKg'; before: number; after: number }
export interface LoadAdjustResult { template: WorkoutTemplate; changes: LoadChange[] }

export interface SetLog { exerciseId: string; name: string; weightKg: number; reps: number; done: boolean }
export interface SessionMetrics {
  durationSec: number; volumeKg: number; volumeDeltaKg: number | null;
  setsDone: number; setsPlanned: number; kcalEst: number; met: number;
  highlights: { exerciseId: string; name: string; deltaKg: number }[];
}

export interface Sm2Card { id: string; ease: number; intervalDays: number; reps: number; dueAt: number /* epoch ms */ }
export type Sm2Grade = 0 | 1 | 2 | 3; // Errei, Difícil, Bom, Fácil

export interface Interval { start: number; end: number } // minutos no dia, end exclusivo
export type BlockKind = 'treino' | 'estudo' | 'refeicao' | 'revisao' | 'leitura' | 'evento' | 'sono' | 'outro';
export interface Block {
  id: string; kind: BlockKind; title: string; subtitle?: string;
  start: number; durationMin: number; fixed: boolean; // fixed = não pode ser movido (iCal, trabalho)
  status: 'pendente' | 'feito' | 'em_andamento' | 'pulado';
  priority: number; // maior = mais importante
}
export interface ProtectedWindows { work?: Interval; training?: Interval; bedtimeMin: number; wakeMin: number }
export interface ReplanMove { blockId: string; title: string; before: number; after: number }
export interface ReplanResult { moves: ReplanMove[]; overflow: { blockId: string; title: string }[]; blocks: Block[] }

export interface NowBlock { block: Block | null; state: 'agora' | 'proximo' | 'livre'; startsInMin?: number }

export interface Food { id: string; name: string; kcal: number; proteinG: number; carbsG: number; fatG: number; group?: string } // por 100 g
export interface FoodPortion { food: Food; grams: number }
export interface Nutrients { kcal: number; proteinG: number; carbsG: number; fatG: number }
export interface MealOption { id: string; title: string; items: FoodPortion[] }
export interface SwapOption { option: MealOption; totals: Nutrients; delta: Nutrients }
export interface ParsedMeal { items: FoodPortion[]; unmatched: string[]; totals: Nutrients }

export type SearchKind = 'treino' | 'alimento' | 'estudo' | 'evento';
export interface SearchDoc { id: string; kind: SearchKind; title: string; subtitle?: string }
export interface SearchGroup { kind: SearchKind; items: SearchDoc[] }

export interface CalEvent { uid: string; title: string; start: number /* epoch ms */; end: number; location?: string; recurring: boolean }

// ---- Tipos adicionados pelos motores (não alteram os anteriores) ----

export interface NextTemplateResult { template: WorkoutTemplate | null; isTrainingDay: boolean }
export interface SessionHistoryItem { templateId: string; date: string }

/** Data/hora de uma propriedade ICS. `kind`: 'utc' (sufixo Z), 'tzid' (TZID=...), 'floating' (sem fuso), 'date' (VALUE=DATE). */
export interface IcsDate { y: number; m: number; d: number; hh: number; mi: number; ss: number; kind: 'utc' | 'tzid' | 'floating' | 'date'; tzid?: string }
export interface IcsRRule { freq: 'DAILY' | 'WEEKLY'; interval: number; count?: number; until?: IcsDate; byDay?: Weekday[] }
export interface RawEvent { uid: string; summary: string; location?: string; dtstart: IcsDate; dtend?: IcsDate; rrule?: IcsRRule; exdates: IcsDate[] }

export interface PushCapResult { allowed: boolean; remaining: number }
export interface AiQuotaResult { allowed: boolean; remaining: number; used: number; limit: number; label: string }
