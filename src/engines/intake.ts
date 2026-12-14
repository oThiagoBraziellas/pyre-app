import type { FoodPortion, Nutrients } from './types';
import type { MealLog, SleepEntry } from '../state/models';
import { validTime } from '../state/setup';
import { parseHM } from '../state/time';
import details from '../../assets/data/taco-details.json';

// Mesmo CSV fixado em scripts/build-taco.mjs. fibra_g por 100 g e lacunas preservadas por numero_alimento.
const fibers: Record<string, number> = details.fibers;
const missing: Record<string, string[]> = details.missing;

export function lacks(id: string, field: keyof Nutrients) {
  return missing[id]?.includes(field) ?? false;
}

export function fiberOf(items: FoodPortion[]) {
  let grams = 0;
  let known = 0;
  for (const { food, grams: portion } of items) {
    if (!Object.hasOwn(fibers, food.id)) continue;
    known++;
    grams += fibers[food.id] * portion / 100;
  }
  return { grams: known ? grams : null, partial: known < items.length };
}

export function portionGrams(value: string) {
  const grams = Number(value.trim().replace(',', '.'));
  return /^\d+(?:[.,]\d+)?$/.test(value.trim()) && Number.isFinite(grams) && grams > 0 ? grams : null;
}

export function recentPortions(logs: MealLog[]) {
  const recent = new Map<string, number>();
  for (const log of [...logs].sort((a, b) => b.at - a.at)) {
    for (const { food, grams } of log.items) {
      if (!recent.has(food.id)) recent.set(food.id, grams);
    }
  }
  return recent;
}

export interface ManualSleep extends SleepEntry {
  bed?: string;
  wake?: string;
  quality?: string;
  awakenings?: number;
}

export function sleepMinutes(bed: string, wake: string) {
  if (!validTime(bed) || !validTime(wake)) return null;
  return (parseHM(wake)! - parseHM(bed)! + 1440) % 1440 || null;
}

export function sleepStats(logs: SleepEntry[]) {
  if (!logs.length) return null;
  const values = logs.map(log => log.minutes);
  const avg = values.reduce((sum, value) => sum + value, 0) / values.length;
  return { mean: Math.round(avg), spread: Math.max(...values) - Math.min(...values) };
}
