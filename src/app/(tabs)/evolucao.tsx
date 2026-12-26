import React, { useState } from 'react';
import { View } from 'react-native';
import { useList, useStore } from '@/state/store';
import { addDays, dur, fmt1, fmtInt, weekOf } from '@/state/time';
import { Hub, LinkRow } from '@/ui/layout/Hub';
import { BarChart } from '@/ui/charts';
import { useNow } from '@/ui/hooks';
import { streakLabel, useTraining } from '@/ui/training';
import { Card, Chip, Gap, Muted, Row, Section, Txt } from '@/ui/components';
import { colors } from '@/ui/theme';

const PERIODS = [[7, '7 dias'], [30, '30 dias'], [90, '3 meses'], [365, '1 ano']] as const;

export default function Evolucao() {
  const { date } = useNow();
  const [days, setDays] = useState<number>(30);
  const on = useStore((s) => s.data.settings.main?.modules);
  const { done, runs, days: active, goal, perWeek, streak } = useTraining(date);
  const studies = useList('study_sessions');
  const nights = useList('sleep').filter((s) => s.minutes > 0);
  const meals = useList('meals');
  const weights = useList('weight').sort((a, b) => a.date.localeCompare(b.date));

  const totals = (end: string) => {
    const from = addDays(end, 1 - days);
    const inside = (x: { date: string }) => x.date >= from && x.date <= end;
    const slept = nights.filter(inside);
    return {
      active: [...active].filter((d) => d >= from && d <= end).length,
      volume: done.filter(inside).reduce((v, s) => v + (s.metrics?.volumeKg ?? 0), 0),
      km: runs.filter(inside).reduce((v, r) => v + r.metrics.distanceM / 1000, 0),
      sleep: slept.length ? slept.reduce((v, s) => v + s.minutes, 0) / slept.length : 0,
      study: studies.filter(inside).reduce((v, s) => v + s.minutes, 0),
      food: new Set(meals.filter(inside).map((m) => m.date)).size,
    };
  };
  const now = totals(date), before = totals(addDays(date, -days));
  type Key = keyof ReturnType<typeof totals>;
  const rows = ([
    ['active', 'Dias de treino', fmtInt, on?.treino], ['volume', 'Carga levantada', (v) => `${fmtInt(v)} kg`, on?.treino], ['km', 'Distância corrida', (v) => `${fmt1(v)} km`, on?.treino],
    ['sleep', 'Sono médio', dur, on?.sono], ['study', 'Tempo de estudo', dur, on?.estudos], ['food', 'Dias com comida anotada', fmtInt, on?.dieta],
  ] as [Key, string, (v: number) => string, boolean | undefined][]).filter((r) => r[3]);
  const bars = perWeek.slice(0, 8).map((n, i) => {
    const monday = weekOf(addDays(date, -7 * i))[0];
    return { label: i ? `${Number(monday.slice(8))}/${Number(monday.slice(5, 7))}` : 'Agora', value: n, top: String(n) };
  }).reverse();
  const weight = weights[weights.length - 1];

  return <Hub title="Evolução" main={<>
    {on?.treino ? <Card style={{ padding: 22 }}>
      <Txt size={34} weight="bold" num>{streakLabel(streak)}</Txt>
      <Muted>{streak.forgiven ? 'Uma semana parada foi perdoada e a sequência continua.' : `Sua meta é treinar ${goal} dias por semana. Uma falha a cada quatro semanas não zera nada.`}</Muted>
      <Gap h={16} />
      <BarChart bars={bars} goal={goal} height={190} />
    </Card> : null}
    <Gap h={24} />
  </>} detail={<>
    <Row style={{ flexWrap: 'wrap', gap: 6 }}>{PERIODS.map(([n, label]) => <Chip key={n} label={label} active={n === days} onPress={() => setDays(n)} />)}</Row>
    <Gap />
    {rows.map(([key, label, format]) => (
      <Row key={key} style={{ gap: 12, minHeight: 64, borderBottomWidth: 1, borderColor: colors.border }}>
        <View style={{ flex: 1 }}><Txt weight="medium">{label}</Txt><Muted size={13} num>{before[key] ? `${format(before[key])} no período anterior` : 'Sem registro no período anterior'}</Muted></View>
        <Txt size={22} weight="semibold" num color={now[key] ? colors.text : colors.textDim}>{now[key] ? format(now[key]) : '–'}</Txt>
      </Row>
    ))}
    <Section title="Detalhes" />
    <LinkRow title="Peso" note={weight ? `${fmt1(weight.kg)} kg no último registro` : 'Registrar o primeiro peso'} icon="trending-up-outline" to="/progresso" />
    {on?.sono ? <LinkRow title="Sono" note="Horas e regularidade" icon="moon-outline" to="/sono" /> : null}
  </>} />;
}
