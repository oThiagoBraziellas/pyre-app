/**
 * Dados vindos do Apple Saúde e do Health Connect. Aqui só a conta, sem acesso ao aparelho.
 * O registro feito à mão usa a data como id e sempre vence: o importado entra como `saude-<data>`.
 */
export interface Span { start: number; end: number; source: string }
export interface Night { date: string; minutes: number; bed: number; wake: number }

const MIN = 60000;
/** Intervalo acordado que ainda pertence à mesma noite. */
const GAP = 90 * MIN;
const pad = (n: number) => String(n).padStart(2, '0');
export const localDate = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const minuteOfDay = (t: number) => { const d = new Date(t); return d.getHours() * 60 + d.getMinutes(); };

/** Junta trechos sobrepostos: dois aparelhos medindo a mesma hora não viram duas. */
function merge(spans: Span[]) {
  const out: { start: number; end: number }[] = [];
  for (const s of [...spans].sort((a, b) => a.start - b.start)) {
    const last = out[out.length - 1];
    if (last && s.start <= last.end) last.end = Math.max(last.end, s.end);
    else out.push({ start: s.start, end: s.end });
  }
  return out;
}

/** Trechos dormidos → noites, na data em que a pessoa acordou. Cochilo (menos de 3 h) fica de fora. */
export function nightsFrom(spans: Span[]): Night[] {
  const valid = spans.filter((s) => Number.isFinite(s.start) && Number.isFinite(s.end) && s.end > s.start && s.end - s.start <= 24 * 60 * MIN);
  const groups: { start: number; end: number }[][] = [];
  for (const s of merge(valid)) {
    const g = groups[groups.length - 1];
    if (g && s.start - g[g.length - 1].end <= GAP) g.push(s); else groups.push([s]);
  }
  const best = new Map<string, Night>();
  for (const g of groups) {
    const minutes = Math.round(g.reduce((n, s) => n + s.end - s.start, 0) / MIN);
    if (minutes < 180 || minutes > 1440) continue;
    const end = g[g.length - 1].end;
    const date = localDate(end);
    if (minutes > (best.get(date)?.minutes ?? 0)) best.set(date, { date, minutes, bed: minuteOfDay(g[0].start), wake: minuteOfDay(end) });
  }
  return [...best.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** Última pesagem de cada dia, com uma casa decimal. */
export function weightsFrom(samples: { at: number; kg: number }[]) {
  const out = new Map<string, number>();
  for (const s of [...samples].sort((a, b) => a.at - b.at)) if (s.kg >= 20 && s.kg <= 400) out.set(localDate(s.at), Math.round(s.kg * 10) / 10);
  return [...out].map(([date, kg]) => ({ date, kg }));
}

/** Só o que mudou, para não regravar o banco a cada abertura. */
export const changed = <T extends { id: string }>(current: Record<string, T>, next: T[]) =>
  next.filter((n) => JSON.stringify(current[n.id]) !== JSON.stringify(n));
