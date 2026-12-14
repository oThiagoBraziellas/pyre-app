// Aritmética de datas 'YYYY-MM-DD' sem fuso (UTC puro, sem relógio do sistema).
const DAY = 86400000;

export function isoToDayNum(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / DAY);
}

export function dayNumToIso(n: number): string {
  return new Date(n * DAY).toISOString().slice(0, 10);
}

export function addDaysIso(iso: string, days: number): string {
  return dayNumToIso(isoToDayNum(iso) + days);
}

/** 0 = domingo. */
export function weekdayOf(iso: string): number {
  return ((isoToDayNum(iso) + 4) % 7 + 7) % 7; // 1970-01-01 foi quinta (4)
}
