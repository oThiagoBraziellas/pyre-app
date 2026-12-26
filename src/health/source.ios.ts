import { Linking } from 'react-native';
import {
  authorizationStatusFor, AuthorizationStatus, CategoryValueSleepAnalysis, isHealthDataAvailable, queryCategorySamples, queryQuantitySamples, queryStatisticsCollectionForQuantity,
  requestAuthorization, saveWorkoutSample, WorkoutActivityType,
} from '@kingstinct/react-native-healthkit';
import { localDate } from '@/engines/health';
import type { HealthData, HealthWorkout } from './source';

export const hub: string | null = 'Apple Saúde';
const ASLEEP: number[] = [CategoryValueSleepAnalysis.asleepUnspecified, CategoryValueSleepAnalysis.asleepCore, CategoryValueSleepAnalysis.asleepDeep, CategoryValueSleepAnalysis.asleepREM];

export async function status(): Promise<'ok' | 'falta' | 'nao'> { return isHealthDataAvailable() ? 'ok' : 'nao'; }
/** A Apple não conta ao app se a leitura foi recusada: os dados só não aparecem. */
export async function connect() {
  return requestAuthorization({
    toRead: ['HKCategoryTypeIdentifierSleepAnalysis', 'HKQuantityTypeIdentifierBodyMass', 'HKQuantityTypeIdentifierStepCount', 'HKQuantityTypeIdentifierRestingHeartRate'],
    toShare: ['HKWorkoutTypeIdentifier', 'HKQuantityTypeIdentifierActiveEnergyBurned', 'HKQuantityTypeIdentifierDistanceWalkingRunning'],
  });
}
/** Só a escrita pode ser conferida no iPhone. */
export async function missing() {
  return { list: authorizationStatusFor('HKWorkoutTypeIdentifier') === AuthorizationStatus.sharingAuthorized ? [] : ['treinos'], all: false };
}

export async function read(from: number, to: number): Promise<HealthData> {
  const query = { filter: { date: { startDate: new Date(from), endDate: new Date(to) } }, limit: 0, ascending: true };
  const midnight = new Date(from); midnight.setHours(0, 0, 0, 0);
  const [sleep, weight, steps, rest] = await Promise.all([
    queryCategorySamples('HKCategoryTypeIdentifierSleepAnalysis', query),
    queryQuantitySamples('HKQuantityTypeIdentifierBodyMass', { ...query, unit: 'kg' }),
    queryStatisticsCollectionForQuantity('HKQuantityTypeIdentifierStepCount', ['cumulativeSum'], midnight, { day: 1 }, { filter: { date: { startDate: midnight, endDate: new Date(to) } } }),
    queryQuantitySamples('HKQuantityTypeIdentifierRestingHeartRate', { ...query, unit: 'count/min' }),
  ]);
  return {
    sleep: sleep.filter((s) => ASLEEP.includes(s.value)).map((s) => ({ start: +s.startDate, end: +s.endDate, source: s.sourceRevision?.source?.bundleIdentifier ?? '' })),
    weight: weight.map((s) => ({ at: +s.startDate, kg: s.quantity })),
    steps: steps.flatMap((s) => s.startDate ? [{ date: localDate(+s.startDate), count: Math.round(s.sumQuantity?.quantity ?? 0) }] : []),
    restingBpm: rest.length ? Math.round(rest[rest.length - 1].quantity) : null,
  };
}

export async function write(list: HealthWorkout[]) {
  for (const w of list) {
    await saveWorkoutSample(
      w.kind === 'corrida' ? WorkoutActivityType.running : WorkoutActivityType.traditionalStrengthTraining, [],
      new Date(w.start), new Date(w.end), { energyBurned: w.kcal || undefined, distance: w.meters },
      { HKSyncIdentifier: `pyre-${w.id}`, HKSyncVersion: 1, HKWorkoutBrandName: 'PYRE' });
  }
}
export async function manage() { await Linking.openURL('x-apple-health://').catch(() => Linking.openSettings()); }
