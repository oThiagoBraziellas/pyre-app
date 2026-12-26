import { Linking } from 'react-native';
import {
  aggregateGroupByPeriod, ExerciseType, getGrantedPermissions, getSdkStatus, initialize, insertRecords, openHealthConnectSettings,
  readRecords, requestPermission, SdkAvailabilityStatus, SleepStageType, type HealthConnectRecord, type Permission, type RecordType,
} from 'react-native-health-connect';
import { localDate } from '@/engines/health';
import type { HealthData, HealthWorkout } from './source';

export const hub: string | null = 'Health Connect';
const PERMISSIONS: Permission[] = [
  { accessType: 'read', recordType: 'SleepSession' }, { accessType: 'read', recordType: 'Weight' },
  { accessType: 'read', recordType: 'Steps' }, { accessType: 'read', recordType: 'RestingHeartRate' },
  { accessType: 'write', recordType: 'ExerciseSession' }, { accessType: 'write', recordType: 'Distance' }, { accessType: 'write', recordType: 'TotalCaloriesBurned' },
];
const ASLEEP: number[] = [SleepStageType.SLEEPING, SleepStageType.LIGHT, SleepStageType.DEEP, SleepStageType.REM];

export async function status(): Promise<'ok' | 'falta' | 'nao'> {
  const s = await getSdkStatus();
  if (s === SdkAvailabilityStatus.SDK_AVAILABLE) return (await initialize()) ? 'ok' : 'nao';
  return s === SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED ? 'falta' : 'nao';
}
export async function connect() { return (await requestPermission(PERMISSIONS)).length > 0; }
const granted = async () => {
  const list = await getGrantedPermissions();
  return (accessType: string, recordType: string) => list.some((p) => p.accessType === accessType && p.recordType === recordType);
};

async function all<T extends RecordType>(type: T, startTime: string, endTime: string) {
  const out: Awaited<ReturnType<typeof readRecords<T>>>['records'] = [];
  let pageToken: string | undefined;
  do {
    const page = await readRecords(type, { timeRangeFilter: { operator: 'between', startTime, endTime }, pageToken });
    out.push(...page.records);
    pageToken = page.pageToken || undefined;
  } while (pageToken);
  return out;
}

export async function read(from: number, to: number): Promise<HealthData> {
  const can = await granted();
  const a = new Date(from).toISOString(); const b = new Date(to).toISOString();
  const data: HealthData = { sleep: [], weight: [], steps: [], restingBpm: null };
  if (can('read', 'SleepSession')) for (const r of await all('SleepSession', a, b)) {
    const source = r.metadata?.dataOrigin ?? '';
    const stages = r.stages?.filter((s) => ASLEEP.includes(s.stage)) ?? [];
    // Sem fases, vale a sessão inteira.
    for (const s of r.stages?.length ? stages : [r]) data.sleep.push({ start: Date.parse(s.startTime), end: Date.parse(s.endTime), source });
  }
  if (can('read', 'Weight')) data.weight = (await all('Weight', a, b)).map((r) => ({ at: Date.parse(r.time), kg: r.weight.inKilograms }));
  if (can('read', 'Steps')) {
    // Período por dia exige hora local, sem fuso. O agregado já tira passos repetidos entre aparelhos.
    const local = (t: number) => `${localDate(t)}T${new Date(t).toTimeString().slice(0, 8)}`;
    const groups = await aggregateGroupByPeriod({ recordType: 'Steps', timeRangeFilter: { operator: 'between', startTime: `${localDate(from)}T00:00:00`, endTime: local(to) }, timeRangeSlicer: { period: 'DAYS', length: 1 } });
    data.steps = groups.map((g) => ({ date: g.startTime.slice(0, 10), count: g.result.COUNT_TOTAL ?? 0 }));
  }
  if (can('read', 'RestingHeartRate')) {
    const last = (await all('RestingHeartRate', a, b)).sort((x, y) => x.time.localeCompare(y.time)).pop();
    data.restingBpm = last ? Math.round(last.beatsPerMinute) : null;
  }
  return data;
}

export async function write(list: HealthWorkout[]) {
  const can = await granted();
  const records: HealthConnectRecord[] = [];
  for (const w of list) {
    const base = (part: string) => ({ startTime: new Date(w.start).toISOString(), endTime: new Date(w.end).toISOString(), metadata: { clientRecordId: `pyre-${w.id}-${part}`, clientRecordVersion: 1 } });
    if (can('write', 'ExerciseSession')) records.push({ recordType: 'ExerciseSession', ...base('treino'), title: w.title, exerciseType: w.kind === 'corrida' ? ExerciseType.RUNNING : ExerciseType.STRENGTH_TRAINING });
    if (w.meters && can('write', 'Distance')) records.push({ recordType: 'Distance', ...base('distancia'), distance: { value: w.meters, unit: 'meters' } });
    if (w.kcal && can('write', 'TotalCaloriesBurned')) records.push({ recordType: 'TotalCaloriesBurned', ...base('calorias'), energy: { value: w.kcal, unit: 'kilocalories' } });
  }
  if (records.length) await insertRecords(records);
}
export async function manage() {
  if ((await status()) === 'falta') await Linking.openURL('market://details?id=com.google.android.apps.healthdata');
  else openHealthConnectSettings();
}
