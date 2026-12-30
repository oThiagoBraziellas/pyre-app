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

/** Um registro por data: o feito à mão (id igual à data) vence o que veio de fora. */
export function onePerDate<T extends { id: string; date: string }>(list: T[]): Map<string, T> {
  const out = new Map<string, T>();
  for (const x of list) if (x.id === x.date || !out.has(x.date)) out.set(x.date, x);
  return out;
}
/** Um peso por data, do mais antigo ao mais novo. */
export const weightsByDate = <T extends { id: string; date: string }>(list: T[]) =>
  [...onePerDate(list).values()].sort((a, b) => a.date.localeCompare(b.date));

/** Início da leitura: meio-dia, 30 dias atrás. Começar de madrugada cortaria uma noite no meio e a regravaria menor. */
export function readFrom(now: number) {
  const d = new Date(now); d.setDate(d.getDate() - 30); d.setHours(12, 0, 0, 0);
  return +d;
}

interface Done { id: string; startedAt: number; endedAt: number | null }
/** Treinos de força e corridas concluídos depois de conectar e ainda não enviados. */
export function workoutsToSend(
  sessions: (Done & { templateId: string; title?: string; metrics: { kcalEst: number; durationSec?: number } | null })[],
  runs: (Done & { metrics: { distanceM: number; kcal: number } })[], since: number, sent: string[],
) {
  const due = (x: Done) => x.endedAt !== null && x.endedAt >= since && !sent.includes(x.id)
    && x.endedAt > x.startedAt && x.endedAt - x.startedAt <= 24 * 60 * MIN;
  return [
    ...sessions.filter((s) => s.templateId !== 'intervalado' && due(s)).map((s) => ({ id: s.id, kind: 'forca' as const, title: s.title ?? 'Treino de força', start: s.startedAt, end: s.metrics?.durationSec ? s.startedAt + s.metrics.durationSec * 1000 : s.endedAt!, kcal: s.metrics?.kcalEst ?? 0 })),
    ...runs.filter(due).map((r) => ({ id: r.id, kind: 'corrida' as const, title: 'Corrida', start: r.startedAt, end: r.endedAt!, kcal: r.metrics.kcal, meters: r.metrics.distanceM })),
  ];
}
