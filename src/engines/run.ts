/**
 * Corrida por GPS. Um ponto entra se a precisão for ≤ 30 m e a velocidade desde o anterior ≤ 12 m/s.
 * Deslocamento menor que 3 m é ruído de quem está parado. `seg` separa trechos: pausa não vira distância.
 * Subida só soma depois de 3 m acumulados sobre a altitude suavizada. Calorias: 1 kcal/kg/km (estimativa).
 */
export interface GpsPoint { lat: number; lon: number; t: number; alt?: number | null; acc?: number | null; seg: number }
export interface Split { km: number; sec: number; partial?: number }
export interface RunMetrics { distanceM: number; activeSec: number; paceSec: number | null; climbM: number; splits: Split[]; kcal: number }

const MAX_ACC = 30, MAX_SPEED = 12, MIN_STEP = 3, CLIMB_STEP = 3;
const rad = (d: number) => (d * Math.PI) / 180;

export function meters(a: Pick<GpsPoint, 'lat' | 'lon'>, b: Pick<GpsPoint, 'lat' | 'lon'>) {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function accepts(last: GpsPoint | undefined, p: GpsPoint): boolean {
  if (![p.lat, p.lon, p.t].every(Number.isFinite) || Math.abs(p.lat) > 90 || Math.abs(p.lon) > 180) return false;
  if (p.acc != null && p.acc > MAX_ACC) return false;
  if (!last || p.seg !== last.seg) return !last || p.t >= last.t;
  const dt = (p.t - last.t) / 1000;
  const d = meters(last, p);
  return dt > 0 && d >= MIN_STEP && d / dt <= MAX_SPEED;
}

function climb(points: GpsPoint[]) {
  let total = 0, base: number | null = null, smooth: number | null = null, seg = -1;
  for (const p of points) {
    if (p.alt == null) continue;
    if (p.seg !== seg || smooth === null) { seg = p.seg; smooth = p.alt; base = p.alt; continue; }
    smooth += (p.alt - smooth) * 0.25;
    if (smooth - base! >= CLIMB_STEP) { total += smooth - base!; base = smooth; }
    else if (smooth < base!) base = smooth;
  }
  return Math.round(total);
}

/** `activeSec` vem do cronômetro, que já desconta pausas. */
export function runMetrics(points: GpsPoint[], activeSec: number, bodyKg: number): RunMetrics {
  let dist = 0, moving = 0, mark = 0, km = 1;
  const splits: Split[] = [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    if (a.seg !== b.seg) continue;
    const d = meters(a, b), dt = (b.t - a.t) / 1000;
    while (d > 0 && dist + d >= km * 1000) {
      // Divide o trecho no ponto exato em que o quilômetro fecha.
      const at = moving + dt * ((km * 1000 - dist) / d);
      splits.push({ km, sec: Math.round(at - mark) });
      mark = at; km += 1;
    }
    dist += d; moving += dt;
  }
  const rest = dist - (km - 1) * 1000;
  if (rest >= 50) splits.push({ km, sec: Math.round(moving - mark), partial: Math.round(rest) });
  return {
    distanceM: Math.round(dist), activeSec: Math.round(activeSec), paceSec: dist >= 50 ? Math.round(activeSec / (dist / 1000)) : null,
    climbM: climb(points), splits, kcal: Math.round((bodyKg * dist) / 1000),
  };
}

/** Ritmo dos últimos 30 s, em segundos por km. Nulo sem movimento recente. */
export function currentPace(points: GpsPoint[], now: number): number | null {
  const recent = points.filter((p) => now - p.t <= 30000);
  let d = 0, sec = 0;
  for (let i = 1; i < recent.length; i++) if (recent[i].seg === recent[i - 1].seg) {
    d += meters(recent[i - 1], recent[i]); sec += (recent[i].t - recent[i - 1].t) / 1000;
  }
  return d >= 15 ? Math.round(sec / (d / 1000)) : null;
}

export const paceLabel = (sec: number | null) => sec === null || sec > 3599 ? '–' : `${Math.floor(sec / 60)}:${String(Math.round(sec) % 60).padStart(2, '0')}`;

/** Reduz o trajeto salvo, sem perder começo, fim nem bordas de pausa. */
export function thin(points: GpsPoint[], max = 1500): GpsPoint[] {
  if (points.length <= max) return points;
  const step = Math.ceil(points.length / max);
  return points.filter((p, i) => i % step === 0 || i === points.length - 1 || p.seg !== points[i - 1]?.seg || p.seg !== points[i + 1]?.seg);
}
