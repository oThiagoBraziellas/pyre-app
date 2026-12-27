import type { Routine, StudySession } from '@/state/models';

const back = (iso: string, n: number) => new Date(Date.parse(`${iso}T12:00:00Z`) - n * 86400000).toISOString().slice(0, 10);

/** Minutos por dia e por matéria nos dias pedidos, da matéria com mais tempo para a com menos. */
export function studyWeek(sessions: Pick<StudySession, 'subjectId' | 'date' | 'minutes'>[], days: string[]) {
  const list = sessions.filter((s) => days.includes(s.date));
  const by: Record<string, number> = {};
  for (const s of list) by[s.subjectId] = (by[s.subjectId] ?? 0) + s.minutes;
  return {
    days: days.map((d) => list.filter((s) => s.date === d).reduce((n, s) => n + s.minutes, 0)),
    subjects: Object.entries(by).map(([id, minutes]) => ({ id, minutes })).sort((a, b) => b.minutes - a.minutes),
  };
}

/** Média das pesagens dos 7 dias até cada registro. Suaviza a variação de água; não é uma medição. */
export const weightTrend = (list: { date: string; kg: number }[]) => list.map((w) => {
  const near = list.filter((x) => x.date <= w.date && x.date > back(w.date, 7));
  return near.reduce((n, x) => n + x.kg, 0) / near.length;
});

/** Tarefas abertas por prazo, a mais antiga primeiro, e as concluídas da mais recente para trás. */
export function taskGroups(tasks: Routine[], today: string): [string, Routine[]][] {
  const open = tasks.filter((t) => !t.done.length).sort((a, b) => (a.due ?? '').localeCompare(b.due ?? ''));
  return ([
    ['Atrasadas', open.filter((t) => t.due && t.due < today)],
    ['Hoje', open.filter((t) => t.due === today)],
    ['Sem data', open.filter((t) => !t.due)],
    ['Depois', open.filter((t) => t.due && t.due > today)],
    ['Concluídas', tasks.filter((t) => t.done.length).sort((a, b) => b.done[0].localeCompare(a.done[0]))],
  ] as [string, Routine[]][]).filter(([, l]) => l.length);
}
