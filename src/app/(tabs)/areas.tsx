import React from 'react';
import { consumedOn } from '@/state/plan';
import { useList, useStore } from '@/state/store';
import { dur, fmtInt, hm } from '@/state/time';
import { Screen, Section, Txt } from '@/ui/components';
import { useDayPlan, useNow, useSleepState } from '@/ui/hooks';
import { Grid, LinkRow, DataCard } from '@/ui/layout/Hub';
import { activeAreas } from '@/ui/navigation/destinations';
import { useSocial } from '@/ui/social/state';


/** Tudo o que não cabe na barra, com o estado de hoje. */
export default function Areas() {
  const now = useNow();
  const settings = useStore((s) => s.data.settings.main);
  const blocks = useDayPlan(now.date)?.blocks ?? [];
  const sleep = useSleepState();
  const studied = useList('study_sessions').filter((x) => x.date === now.date).reduce((n, x) => n + x.minutes, 0);
  const tasks = useList('routines').filter((r) => !r.paused && (r.kind === 'task' ? !r.done.length : !r.done.includes(now.date))).length;
  useStore((s) => s.data.meals);
  const messages = useSocial((s) => s.unread.messages);
  if (!settings) return null;
  const train = blocks.find((b) => b.kind === 'treino' && b.status !== 'pulado');
  const event = blocks.find((b) => b.kind === 'evento' && b.start + b.durationMin > now.min);
  const eaten = Math.round(consumedOn(now.date).kcal);
  const value = {
    treino: !train ? 'Descanso' : train.status === 'feito' ? 'Feito' : hm(train.start), dieta: eaten ? fmtInt(eaten) : '–', estudos: studied ? `${studied} min` : '–', sono: sleep?.night ? dur(sleep.night.minutes) : '–',
  };
  const note = {
    treino: !train ? 'Sem treino hoje' : train.title.replace(/^Treino \w · /, ''), dieta: eaten ? 'calorias hoje' : 'Nada anotado hoje', estudos: studied ? 'de foco hoje' : 'Nenhum foco hoje', sono: sleep?.night ? 'na última noite' : 'Sem registro de hoje',
  };
  return <Screen>
    <Txt size={28} weight="bold" accessibilityRole="header" style={{ marginTop: 12, marginBottom: 8 }}>Áreas</Txt>
    <Grid>{activeAreas(settings.modules).map((a) => <DataCard key={a.key} icon={a.icon} name={a.title} value={value[a.key]} note={note[a.key]} to={`/${a.key}`} />)}</Grid>
    <Section title="Organização" />
    {settings.modules.agenda ? <LinkRow icon="calendar-outline" title="Agenda" note={event ? `${event.title} às ${hm(event.start)}` : 'Nada marcado para hoje'} to="/agenda" /> : null}
    <LinkRow icon="checkbox-outline" title="Tarefas e hábitos" note={tasks ? `${tasks} para hoje` : 'Nada pendente'} to="/planejamento" />
    <LinkRow icon="help-buoy-outline" title="Assistente" note="Perguntas sobre seus registros" to="/assistente" />
    <Section title="Pessoas" />
    <LinkRow icon="people-outline" title="Comunidade" note={messages ? `${messages} ${messages === 1 ? 'conversa nova' : 'conversas novas'}` : 'Publicações, clubes e conversas'} to="/comunidade" />
    <Section title="Ajustar" />
    <LinkRow icon="options-outline" title="Áreas e metas" note="Ligar áreas, mudar metas e a barra" to="/configuracoes/areas" />
  </Screen>;
}
