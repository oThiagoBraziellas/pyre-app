import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { bests } from '@/engines';
import { onePerDate, weightsByDate } from '@/engines/health';
import type { ModuleKey } from '@/state/models';
import { consumedOn, templateForDay } from '@/state/plan';
import { useList, useStore } from '@/state/store';
import { addDays, dur, fmt1, hm, weekOf, weekdayOf } from '@/state/time';
import { Button, Gap, IconButton, Muted, Row, Section, Sheet, Toggle, Txt, type IconName } from './components';
import { DataCard, Grid } from './layout/Hub';
import { useNow, useSleepState } from './hooks';
import { useTraining } from './training';
import { colors } from './theme';

interface Mine { id: string; name: string; module?: ModuleKey; icon: IconName; value: string; note: string; to: string; week?: number[] }

const lastDays = (date: string) => Array.from({ length: 7 }, (_, i) => addDays(date, i - 6));

/** Cartões feitos só com o que a pessoa anotou. Sem registro, o cartão convida em vez de mostrar zero. */
function useMine(): Mine[] {
  const now = useNow();
  const me = useStore((s) => s.data.profile.me);
  const settings = useStore((s) => s.data.settings.main);
  const waters = useStore((s) => s.data.water);
  const water = waters[now.date]?.ml ?? 0;
  useStore((s) => s.data.meals);
  const t = useTraining(now.date);
  const sleep = useSleepState();
  const studies = useList('study_sessions');
  const studyOn = (d: string) => studies.filter((x) => x.date === d).reduce((n, x) => n + x.minutes, 0);
  const studied = studyOn(now.date);
  const weights = weightsByDate(useList('weight'));
  const slept = onePerDate(useList('sleep')); const nights = slept.size;
  if (!me || !settings) return [];
  const { template } = templateForDay(now.date, me);
  const eaten = consumedOn(now.date); const g = settings.goals;
  const missing = Math.round(g.proteinG - eaten.proteinG);
  const km = t.runs.filter((r) => weekOf(now.date).includes(r.date)).reduce((n, r) => n + r.metrics.distanceM / 1000, 0);
  const record = Object.entries(bests(t.done.flatMap((s) => s.sets))).filter(([, b]) => b.weightKg > 0).sort((a, b) => (b[1].rm ?? 0) - (a[1].rm ?? 0))[0];
  const trained = t.days.has(now.date); const today = me.trainingDays.includes(weekdayOf(now.date));
  const kg = weights[weights.length - 1]?.kg ?? (me.bodyKnown===false ? undefined : me.weightKg); const left = kg && me.targetWeightKg ? me.targetWeightKg - kg : 0;
  const days = lastDays(now.date);
  /** Semana de 0 a 1. Sem meta, a referência é o maior dia. Sem nenhum registro, não há barra. */
  const week = (f: (d: string) => number, target?: number) => { const v = days.map(f); const top = target || Math.max(...v); return top && v.some((x) => x > 0) ? v.map((x) => x / top) : undefined; };
  const all: Mine[] = [
    { id: 'treino', name: 'Treino de hoje', module: 'treino', icon: 'barbell-outline', value: trained ? 'Feito' : today ? template?.title ?? 'Escolher' : 'Descanso', note: trained ? 'Sessão concluída' : today && !template ? 'Monte sua primeira ficha' : today && template ? `${template.exercises.length} exercícios · ~${template.estMin} min` : 'Também faz parte do plano', to: '/treino' },
    { id: 'proteina', name: 'Proteína', module: 'dieta', icon: 'nutrition', value: !g.proteinG ? Math.round(eaten.proteinG)+' g' : missing > 0 ? `${missing} g` : 'Fechada', note: !g.proteinG ? 'Registrado hoje' : missing > 0 ? 'de proteína para hoje' : 'Proteína do dia', to: missing > 0 ? '/dieta/receitas' : '/dieta', week: week((d) => consumedOn(d).proteinG, g.proteinG) },
    { id: 'agua', name: 'Água', module: 'dieta', icon: 'water-outline', value: !g.waterMl ? water+' ml' : water >= g.waterMl ? 'Fechada' : `${fmt1(Math.max(0, g.waterMl - water) / 1000)} L`, note: !g.waterMl ? 'Registrado hoje' : water >= g.waterMl ? 'Água do dia' : 'de água até a meta', to: '/dieta', week: week((d) => waters[d]?.ml ?? 0, g.waterMl) },
    { id: 'sono', name: 'Sono', module: 'sono', icon: 'moon-outline', value: sleep?.night ? dur(sleep.night.minutes) : nights ? 'Anotar' : hm(settings.bedtimeMin), note: sleep?.night ? 'na última noite' : nights ? 'a última noite' : 'sua hora de deitar', to: '/sono', week: week((d) => slept.get(d)?.minutes ?? 0, settings.sleepGoalMin) },
    { id: 'estudo', name: 'Estudo', module: 'estudos', icon: 'book-outline', value: studied ? `${studied} min` : 'Iniciar foco', note: studied ? 'de foco hoje' : 'Escolha uma matéria', to: '/estudos', week: week(studyOn) },
    { id: 'sequencia', name: 'Frequência', module: 'treino', icon: 'calendar-outline', value: `${t.perWeek[0]} de ${t.goal}`, note: t.streak.weeks ? `${t.streak.weeks} ${t.streak.weeks === 1 ? 'semana seguida' : 'semanas seguidas'}` : 'treinos nesta semana', to: '/evolucao', week: week((d) => t.days.has(d) ? 1 : 0, 1) },
    { id: 'corrida', name: 'Corrida', module: 'treino', icon: 'walk-outline', value: km ? `${fmt1(km)} km` : 'Correr', note: km ? 'corridos na semana' : 'Livre ou com meta', to: '/corrida' },
    { id: 'recorde', name: 'Recorde', module: 'treino', icon: 'trophy', value: record ? `${fmt1(record[1].weightKg)} kg` : 'Sua marca', note: record ? record[0] : 'Aparece no primeiro treino com carga', to: '/evolucao' },
    { id: 'peso', name: 'Peso', module: settings.modules.treino ? 'treino' : 'dieta', icon: 'scale-outline', value: kg ? `${fmt1(kg)} kg` : 'Pesar', note: Math.abs(left) >= 0.1 ? `${left < 0 ? 'faltam' : 'ganhar'} ${fmt1(Math.abs(left))} kg` : kg ? 'no último registro' : 'Uma vez por semana', to: '/progresso' },
  ];
  // Sem escolha da pessoa, mostra o que muda todo dia.
  const order = settings.cards ?? (me.trainingType === 'corrida' ? ['corrida', 'agua', 'proteina', 'sono'] : ['agua', 'proteina', 'sono', 'sequencia']);
  const usable = all.filter((c) => !c.module || settings.modules[c.module]);
  return [...order.flatMap((id) => usable.filter((c) => c.id === id)), ...usable.filter((c) => !order.includes(c.id)).map((c) => ({ ...c, id: `-${c.id}` }))];
}

export function MyCards() {
  const { date: today } = useNow();
  const mine = useMine();
  const settings = useStore((s) => s.data.settings.main);
  const [edit, setEdit] = useState(false);
  if (!settings || !mine.length) return null;
  const chosen = mine.filter((c) => c.id[0] !== '-'); const off = mine.filter((c) => c.id[0] === '-').map((c) => ({ ...c, id: c.id.slice(1) }));
  // Cartão de módulo desligado continua guardado, para voltar no lugar quando o módulo voltar.
  const known = new Set(mine.map((c) => c.id.replace('-', '')));
  const save = (ids: string[]) => void useStore.getState().put('settings', { ...settings, cards: [...ids, ...(settings.cards ?? []).filter((id) => !known.has(id))] });
  const ids = chosen.map((c) => c.id);
  const up = (i: number) => { const n = [...ids]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; save(n); };
  return <View>
    <Section title="Resumo" right={<Button title="Personalizar" variant="ghost" small onPress={() => setEdit(true)} />} />
    {chosen.length ? <Grid>{chosen.map((c) => <DataCard key={c.id} icon={c.icon} name={c.name} value={c.value} note={c.note} to={c.to} week={c.week && { days: lastDays(today), values: c.week, today }} />)}</Grid> : <Muted>Escolha o que quer acompanhar.</Muted>}
    <Sheet visible={edit} onClose={() => setEdit(false)}>
      <Txt size={19} weight="semibold">Resumo</Txt><Muted size={14}>Escolha o que aparece e ajuste a ordem.</Muted><Gap h={8} />
      <ScrollView style={{ flexShrink: 1 }}>{[...chosen, ...off].map((c, i) => { const on = i < chosen.length; return <Row key={c.id} style={{ gap: 8, minHeight: 56, borderBottomWidth: 1, borderColor: colors.border }}>
        <Txt weight="medium" style={{ flex: 1 }}>{c.name}</Txt>
        {on && i > 0 ? <IconButton name="arrow-up" label={`Subir ${c.name}`} onPress={() => up(i)} /> : null}
        <Toggle label={c.name} value={on} onChange={(v) => save(v ? [...ids, c.id] : ids.filter((x) => x !== c.id))} />
      </Row>; })}</ScrollView>
      <Gap h={14} /><Button title="Pronto" onPress={() => setEdit(false)} />
    </Sheet>
  </View>;
}
