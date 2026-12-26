import { accepts, currentPace, meters, paceLabel, runMetrics, thin, type GpsPoint } from './run';

// 1 grau de latitude ≈ 111,195 km. Corrida em linha reta para o norte, 10 m a cada 3 s (5:00/km).
const line = (n: number, seg = 0, from = 0, t0 = 0): GpsPoint[] =>
  Array.from({ length: n }, (_, i) => ({ lat: ((from + i) * 10) / 111194.93, lon: 0, t: t0 + i * 3000, acc: 5, seg }));

test('distância, ritmo e parciais', () => {
  const m = runMetrics(line(251), 750, 70);
  expect(m.distanceM).toBe(2500);
  expect(m.paceSec).toBe(300);
  expect(m.splits).toEqual([{ km: 1, sec: 300 }, { km: 2, sec: 300 }, { km: 3, sec: 150, partial: 500 }]);
  expect(m.kcal).toBe(175);
});
test('pausa não soma distância nem tempo de parcial', () => {
  const pts = [...line(51), ...line(51, 1, 100, 900000)];
  expect(runMetrics(pts, 300, 70).distanceM).toBe(1000);
  expect(runMetrics(pts, 300, 70).splits[0]?.sec ?? 300).toBe(300);
});
test('recusa ponto impreciso, salto, tremor e coordenada inválida', () => {
  const a = line(1)[0];
  const at = (dm: number, dt: number, acc = 5): GpsPoint => ({ lat: dm / 111194.93, lon: 0, t: dt * 1000, acc, seg: 0 });
  expect(accepts(undefined, a)).toBe(true);
  expect(accepts(a, at(10, 3))).toBe(true);
  expect(accepts(a, at(10, 3, 80))).toBe(false);
  expect(accepts(a, at(500, 3))).toBe(false);
  expect(accepts(a, at(1, 3))).toBe(false);
  expect(accepts(a, at(10, 0))).toBe(false);
  expect(accepts(undefined, { ...a, lat: NaN })).toBe(false);
});
test('subida ignora ruído e soma ladeira', () => {
  const noise = line(100).map((p, i) => ({ ...p, alt: 100 + (i % 2) }));
  expect(runMetrics(noise, 300, 70).climbM).toBe(0);
  const hill = line(200).map((p, i) => ({ ...p, alt: Math.min(50, i) }));
  expect(runMetrics(hill, 600, 70).climbM).toBeGreaterThan(44);
  expect(runMetrics(hill, 600, 70).climbM).toBeLessThanOrEqual(50);
});
test('ritmo atual usa só os últimos 30 s', () => {
  const pts = line(100);
  expect(currentPace(pts, pts[99].t)).toBe(300);
  expect(currentPace(pts, pts[99].t + 60000)).toBeNull();
  expect(paceLabel(305)).toBe('5:05');
  expect(paceLabel(null)).toBe('–');
});
test('reduzir mantém pontas e pausas; esconder tira as pontas', () => {
  const pts = [...line(2000), ...line(2000, 1, 2000, 6000000)];
  const t = thin(pts, 500);
  expect(t.length).toBeLessThan(520);
  expect(t[0]).toBe(pts[0]); expect(t[t.length - 1]).toBe(pts[3999]);
  expect(t).toContain(pts[1999]); expect(t).toContain(pts[2000]);
});
test('sem pontos não quebra', () => expect(runMetrics([], 10, 70)).toMatchObject({ distanceM: 0, paceSec: null, splits: [], climbM: 0 }));
