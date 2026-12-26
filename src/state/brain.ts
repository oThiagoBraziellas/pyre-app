// Liga o cérebro (src/engines/brain.ts) aos dados do aparelho e executa só o que a pessoa escolheu.
import { useMemo } from 'react';
import { P, think, type BrainInput, type Decision, type Option, type Proposal } from '@/engines/brain';
import { nutrientsOf } from '@/engines/dietSwap';
import { recovery, weeklyVolume } from '@/engines';
import type { Block, Weekday } from '@/engines/types';
import { exerciseByName } from './catalog';
import type { Collections, Session } from './models';
import { ensureDayPlan, eventsForDay, minOfDay, nightsByDate, templateForDay, trainBlock, versionOf } from './plan';
import { getState, useStore } from './store';
import { addDays, todayISO } from './time';

type Data = ReturnType<typeof getState>['data'];
const trains = (b: Block) => b.kind === 'treino';
const strength = (kg: number, reps: number) => kg ? kg * (1 + Math.min(reps, 12) / 30) : reps;

/** Quanto cada músculo descansou, pelas sessões dos últimos quatro dias. */
function freshness(done: Session[], now: number) {
  return recovery(done.filter((s) => now - s.endedAt! < 4 * 86400000).flatMap((s) => Object.entries(weeklyVolume(s.sets.filter((x) => x.done).flatMap((x) => {
    const e = exerciseByName(x.name); return e && !['Cardio', 'Mobilidade'].includes(e.muscle) ? [e] : [];
  }))).map(([muscle, sets]) => ({ muscle, sets, hoursAgo: (now - s.endedAt!) / 3600000 }))));
}

export function brainInput(data: Data, date: string, minute: number, now: number): BrainInput | null {
  const settings = data.settings.main; const profile = data.profile.me;
  if (!settings || !profile) return null;
  const since = addDays(date, -120);
  const done = Object.values(data.sessions).filter((s) => s.endedAt && s.date >= since && s.date <= date && s.sets.some((x) => x.done)).sort((a, b) => a.startedAt - b.startedAt);
  const runs = Object.values(data.runs).filter((r) => r.date >= since && r.date <= date);
  const active = new Set([...done.map((s) => s.date), ...runs.map((r) => r.date)]);
  const plan = data.blocks[date];
  const fresh = freshness(done, now);
  const sheets = Object.values(data.templates).sort((a, b) => a.letter.localeCompare(b.letter)).map((t) => ({
    id: t.id, title: t.title,
    weakest: t.exercises.flatMap((e) => { const m = exerciseByName(e.name)?.muscle; return m ? [{ muscle: m, value: fresh[m] ?? 1 }] : []; }).sort((a, b) => a.value - b.value)[0] ?? null,
  }));
  const block = plan?.blocks.find((b) => trains(b) && b.status === 'pendente');
  const sheet = block && data.templates[block.id.replace(/^train-/, '')];
  const open = Object.values(data.sessions).some((s) => !s.endedAt && s.date === date);
  const real = (id: string) => done.filter((s) => s.templateId === id && !s.adjusted && s.metrics && s.metrics.setsDone >= s.metrics.setsPlanned * 0.8).slice(-5).map((s) => Math.round(s.metrics!.durationSec / 60));

  const lifts = new Map<string, { scores: number[]; first: string; last: string }>();
  for (const s of done) {
    if (s.adjusted) continue; // versão leve não é queda de força
    const best = new Map<string, number>();
    for (const x of s.sets) if (x.done) best.set(x.name, Math.max(best.get(x.name) ?? 0, strength(x.weightKg, x.reps)));
    for (const [name, score] of best) {
      const l = lifts.get(name) ?? { scores: [], first: s.date, last: s.date };
      l.scores.push(score); l.last = s.date; lifts.set(name, l);
    }
  }
  const meals = Object.values(data.meals).filter((m) => m.date === date);
  const agenda = settings.modules.agenda ? Object.values(data.events) : [];
  // Evento de dia inteiro começa à meia-noite: conta como assunto do dia, não como hora de acordar.
  const on = (d: string) => eventsForDay(d, agenda).filter((e) => todayISO(new Date(e.start)) === d);
  const tomorrow = addDays(date, 1);
  return {
    date, minute, on: settings.modules, bedMin: settings.bedtimeMin, wakeMin: settings.wakeMin, sleepGoalMin: settings.sleepGoalMin, work: settings.work,
    trainingDays: profile.trainingDays, feelings: Object.values(data.checkins),
    nights: [...nightsByDate(data.sleep).values()].map((n) => ({ date: n.date, minutes: n.minutes, watch: n.id !== n.date })),
    blocks: (plan?.blocks ?? []).filter((b) => !(b.kind === 'evento' && b.durationMin >= 1440)), // feriado não ocupa hora
    tomorrow: on(tomorrow).map((e) => ({ title: e.title, start: minOfDay(e.start) })).filter((e) => e.start > 0),
    upcoming: [1, 2, 3, 4, 5, 6, 7].flatMap((n) => on(addDays(date, n)).map((e) => ({ title: e.title, date: addDays(date, n) }))),
    plan: settings.modules.treino && block && sheet && !open && !active.has(date) ? { title: sheet.title, minutes: sheet.estMin, past: real(sheet.id), start: block.start, adapted: !!plan.variant, sheet: sheet.id } : null,
    trainedToday: active.has(date), sheets,
    history: [...done.map((s) => ({ date: s.date, sets: s.sets.filter((x) => x.done).length })), ...runs.map((r) => ({ date: r.date, sets: 0 }))],
    // Treino que a pessoa tirou do dia (pulado) foi combinado: não é falta.
    tries: Object.values(data.blocks).filter((p) => p.id >= addDays(date, -56) && p.id < date).flatMap((p): BrainInput['tries'] => {
      const b = p.blocks.filter(trains);
      return active.has(p.id) || b.some((x) => x.status === 'feito') ? [{ date: p.id, done: true }] : b.some((x) => x.status !== 'pulado') ? [{ date: p.id, done: false }] : [];
    }),
    food: settings.modules.dieta && settings.goals.proteinG ? { meals: meals.length, proteinLeft: settings.goals.proteinG - nutrientsOf(meals.flatMap((m) => m.items)).proteinG } : null,
    lifts: [...lifts].map(([name, l]) => ({ name, scores: l.scores, days: Math.round((Date.parse(l.last) - Date.parse(l.first)) / 86400000) })),
    focusUntil: settings.focusUntil, decisions: Object.values(data.decisions),
  };
}

/** Leitura e proposta de agora. A proposta some quando a pessoa desliga as sugestões; proteção não. */
export function useBrain(date: string, minute: number) {
  const data = useStore((s) => s.data);
  return useMemo(() => {
    const input = brainInput(data, date, minute, Date.now());
    const proposal = input && think(input);
    return { input, proposal: proposal && (data.settings.main?.brain !== false || proposal.priority === 1) ? proposal : null };
  }, [data, date, minute]);
}

const put = <K extends keyof Collections>(c: K, item: Collections[K] & { id: string }) => void getState().put(c, item);

/** Aplica a escolha e devolve como desfazer tudo de uma vez. */
export function decide(p: Proposal, option: Option | null, date: string): () => void {
  const { data } = getState();
  const act = option?.act;
  const undo: (() => void)[] = [];
  const save = <K extends keyof Collections>(c: K, item: Collections[K] & { id: string }) => {
    const before = getState().data[c][item.id] as (Collections[K] & { id: string }) | undefined;
    undo.unshift(() => (before ? put(c, before) : getState().remove(c, item.id)));
    put(c, item);
  };
  const plan = ensureDayPlan(date);
  const settings = data.settings.main; const profile = data.profile.me;
  const today = (f: (b: Block) => Block, extra: Partial<Collections['blocks']> = {}) => {
    if (plan) save('blocks', { ...plan, ...extra, blocks: plan.blocks.map((b) => (trains(b) && b.status === 'pendente' ? f(b) : b)).sort((a, b) => a.start - b.start) });
  };
  if (act?.type === 'leve' || act?.type === 'curta') {
    const sheet = plan?.blocks.find((b) => trains(b) && b.status === 'pendente')?.id.replace(/^train-/, '') ?? '';
    const variant = act.type === 'leve' ? { kind: 'leve', cut: act.cut } as const : { kind: 'curta', minutes: act.minutes } as const;
    const t = data.templates[sheet];
    today((b) => ({ ...b, durationMin: t ? versionOf(t, variant).estMin : b.durationMin, subtitle: act.type === 'leve' ? 'versão leve' : 'versão curta' }), { variant });
  }
  if (act?.type === 'encaixar') today((b) => ({ ...b, start: act.start }));
  if (act?.type === 'descansar') today((b) => ({ ...b, status: 'pulado' }));
  if (act?.type === 'trocar') { const t = data.templates[act.sheet]; if (t) today((b) => ({ ...b, ...trainBlock(t) })); }
  if (act?.type === 'mover' && profile) {
    const mine = plan?.blocks.find((b) => trains(b) && b.status === 'pendente');
    const t = templateForDay(date, profile).template;
    const block: Block | null = mine ?? (t ? { ...trainBlock(t), kind: 'treino', start: profile.trainingTimeMin, fixed: false, status: 'pendente', priority: 4 } : null);
    if (act.date !== date) today((b) => ({ ...b, status: 'pulado' }));
    const target = ensureDayPlan(act.date);
    if (target && block) save('blocks', { ...target, blocks: [...target.blocks.filter((b) => b.id !== block.id), { ...block, status: 'pendente' as const }].sort((a, b) => a.start - b.start) });
  }
  if (act?.type === 'barreira') save('checkins', { ...data.checkins[date], id: date, barrier: act.barrier });
  if (act?.type === 'foco' && settings) save('settings', { ...settings, focusUntil: act.until });
  if (act?.type === 'dia' && profile) {
    const days = [...new Set([...profile.trainingDays.filter((d) => d !== act.from), act.to])].sort((a, b) => a - b) as Weekday[];
    save('profile', { ...profile, trainingDays: days });
  }
  save('decisions', { id: `${date}-${p.key}`, date, at: Date.now(), key: p.key, choice: act?.type ?? 'dispensar', ...(option ? { act: option.act, label: option.label } : null) } as Decision);
  // O histórico tem prazo: passou de 90 dias, some do aparelho e da conta.
  const limit = addDays(date, -P.keepDays);
  for (const d of Object.values(data.decisions)) if (d.date < limit) getState().remove('decisions', d.id);
  return () => undo.forEach((f) => f());
}
