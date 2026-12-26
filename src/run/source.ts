// GPS no celular: serviço em primeiro plano no Android e localização em segundo plano no iOS.
// Só começa por toque da pessoa e com o app aberto, por isso basta a permissão "durante o uso".
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import type { GpsPoint } from '@/engines/run';

const TASK = 'pyre-corrida';
type Raw = Omit<GpsPoint, 'seg'>;
export const background = true;

const toPoint = ({ coords: c, timestamp }: Location.LocationObject): Raw => ({ lat: c.latitude, lon: c.longitude, alt: c.altitude, acc: c.accuracy, t: timestamp });

TaskManager.defineTask<{ locations: Location.LocationObject[] }>(TASK, async ({ data, error }) => {
  if (error || !data) return;
  const { onPoints } = await import('./tracker');
  await onPoints(data.locations.map(toPoint));
});

export async function startSource(_on: (p: Raw[]) => void, fail: (m: string) => void): Promise<boolean> {
  try {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) { fail('Libere a localização nos ajustes do celular para gravar a corrida.'); return false; }
    if (!(await Location.hasServicesEnabledAsync())) { fail('Ligue o GPS do celular.'); return false; }
    await Location.startLocationUpdatesAsync(TASK, {
      accuracy: Location.Accuracy.BestForNavigation, timeInterval: 2000, distanceInterval: 5,
      activityType: Location.ActivityType.Fitness, pausesUpdatesAutomatically: false, showsBackgroundLocationIndicator: true,
      foregroundService: { notificationTitle: 'Corrida em andamento', notificationBody: 'O PYRE está gravando seu trajeto.', notificationColor: '#D3FB52' },
    });
    return true;
  } catch {
    fail('Não foi possível ligar o GPS. Tente de novo.');
    return false;
  }
}
export async function stopSource() {
  if (await Location.hasStartedLocationUpdatesAsync(TASK).catch(() => false)) await Location.stopLocationUpdatesAsync(TASK);
}
