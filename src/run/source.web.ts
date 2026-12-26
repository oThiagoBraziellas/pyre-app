// No navegador o GPS só funciona com a aba aberta e a tela ligada.
import type { GpsPoint } from '@/engines/run';
let watch: number | null = null;

export const background = false;
export function startSource(on: (p: Omit<GpsPoint, 'seg'>[]) => void, fail: (m: string) => void): Promise<boolean> {
  if (!navigator.geolocation) { fail('Este navegador não informa a localização.'); return Promise.resolve(false); }
  return new Promise((done) => {
    let answered = false;
    watch = navigator.geolocation.watchPosition(
      ({ coords: c, timestamp }) => {
        if (!answered) { answered = true; done(true); }
        on([{ lat: c.latitude, lon: c.longitude, alt: c.altitude, acc: c.accuracy, t: timestamp }]);
      },
      (e) => {
        // Parado, o navegador não manda ponto novo e acusa tempo esgotado: não é falha.
        if (answered && e.code === e.TIMEOUT) return;
        fail(e.code === e.PERMISSION_DENIED ? 'Libere a localização nas configurações do navegador para gravar a corrida.' : 'Sem sinal de GPS. Vá para um lugar aberto.');
        if (!answered) { answered = true; void stopSource(); done(false); }
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 },
    );
  });
}
export async function stopSource() {
  if (watch !== null) navigator.geolocation.clearWatch(watch);
  watch = null;
}
