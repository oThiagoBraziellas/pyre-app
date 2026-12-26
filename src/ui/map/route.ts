import type { GpsPoint } from '@/engines/run';
import style from '../../../assets/data/map-dark.json';

// Estilo escuro do OpenFreeMap com ruas mais claras, guardado aqui para a cor ser nossa.
export const MAP_STYLE = style as never;
export const PITCH = 50;
export interface RouteMapProps { points: GpsPoint[]; /** acompanha a pessoa durante a corrida */ follow?: boolean; padding?: { top: number; bottom: number } }

export function lines(points: GpsPoint[]): GeoJSON.Feature<GeoJSON.MultiLineString> {
  const by = new Map<number, [number, number][]>();
  for (const p of points) {
    const line = by.get(p.seg);
    if (line) line.push([p.lon, p.lat]); else by.set(p.seg, [[p.lon, p.lat]]);
  }
  return { type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: [...by.values()].filter((l) => l.length > 1) } };
}
export function bounds(points: GpsPoint[]): [number, number, number, number] {
  return points.reduce<[number, number, number, number]>(
    ([w, s, e, n], p) => [Math.min(w, p.lon), Math.min(s, p.lat), Math.max(e, p.lon), Math.max(n, p.lat)],
    [180, 90, -180, -90],
  );
}
