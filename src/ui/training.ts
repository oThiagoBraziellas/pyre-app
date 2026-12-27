import { useMemo } from 'react';
import { recovery, weeklyVolume, weekStreak } from '@/engines';
import { exerciseByName } from '@/state/catalog';
import { useList, useStore } from '@/state/store';
import { addDays, fmt1, weekOf } from '@/state/time';

const WEEKS = 26;
/** Treinos e corridas juntos: dias ativos, constância semanal e séries por músculo. */
export function useTraining(date: string) {
  const sessions = useList('sessions');
  const runs = useList('runs');
  const goal = useStore((s) => s.data.profile.me?.trainingDays.length ?? 0);
  return useMemo(() => {
    const done = sessions.filter((s) => s.endedAt);
    const days = new Set([...done.map((s) => s.date), ...runs.map((r) => r.date)]);
    const perWeek = Array.from({ length: WEEKS }, (_, i) => weekOf(addDays(date, -7 * i)).filter((d) => days.has(d)).length);
    const week = weekOf(date);
    const muscles = weeklyVolume(done.filter((s) => week.includes(s.date)).flatMap((s) => s.sets).filter((s) => s.done).flatMap((s) => {
      const e = exerciseByName(s.name);
      return e && !['Cardio', 'Mobilidade'].includes(e.muscle) ? [e] : [];
    }));
    const now = Date.now();
    const fresh = recovery(done.filter((s) => now - s.endedAt! < 4 * 86400000).flatMap((s) => Object.entries(weeklyVolume(s.sets.filter((x) => x.done).flatMap((x) => { const e = exerciseByName(x.name); return e && !['Cardio', 'Mobilidade'].includes(e.muscle) ? [e] : []; })))
      .map(([muscle, sets]) => ({ muscle, sets, hoursAgo: (now - s.endedAt!) / 3600000 }))));
    // Toneladas das últimas 8 semanas, da mais antiga para a atual.
    const tons = Array.from({ length: 8 }, (_, i) => {
      const days7 = weekOf(addDays(date, -7 * (7 - i)));
      const kg = done.filter((x) => days7.includes(x.date)).reduce((v, x) => v + (x.metrics?.volumeKg ?? 0), 0);
      return { label: i === 7 ? 'Agora' : `${Number(days7[0].slice(8))}/${Number(days7[0].slice(5, 7))}`, value: kg, top: kg ? `${fmt1(kg / 1000)} t` : '–' };
    });
    return { tons, fresh, done, runs, days, goal, perWeek, streak: weekStreak(perWeek, goal), muscles };
  }, [sessions, runs, goal, date]);
}
export const streakLabel = ({ weeks }: { weeks: number }) => weeks ? `${weeks} ${weeks === 1 ? 'semana seguida' : 'semanas seguidas'}` : 'Comece a sequência';
