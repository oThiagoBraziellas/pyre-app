import React, { useState } from 'react';
import { View } from 'react-native';
import { bests } from '@/engines';
import { onePerDate, weightsByDate } from '@/engines/health';
import { savePrefs } from '@/state/prefs';
import { useList, useStore } from '@/state/store';
import { addDays, dur, fmt1, fmtInt, weekOf } from '@/state/time';
import { Hub, LinkRow } from '@/ui/layout/Hub';
import { BarChart } from '@/ui/charts';
import { useNow } from '@/ui/hooks';
import { useTraining } from '@/ui/training';
import { Card, Chip, Gap, Muted, Row, Section, Tile, Txt } from '@/ui/components';
import { ExerciseThumb } from '@/ui/figure';
import { Constancia } from '@/ui/Constancia';
import { Tally } from '@/ui/Marca';
import { Palco } from '@/ui/Palco';
import { SwitchRow } from '@/ui/settings';
import { colors } from '@/ui/theme';

const PERIODS = [[7, '7 dias'], [30, '30 dias'], [90, '3 meses'], [365, '1 ano']] as const;

const ICON = { active: 'calendar', volume: 'barbell', km: 'walk', sleep: 'moon', study: 'book', food: 'restaurant' } as const;

export default function Evolucao() {
  const { date } = useNow();
  const [days, setDays] = useState<number>(30);
  const on = useStore((s) => s.data.settings.main?.modules);
  const { done, runs, days: active, goal, perWeek, streak } = useTraining(date);
  const studies = useList('study_sessions');
  const nights = [...onePerDate(useList('sleep')).values()].filter((s) => s.minutes > 0);
  const meals = useList('meals');
  const tracking = useStore((s) => s.data.settings.main?.constancia?.enabled);
  const habits = useList('routines').filter((r) => r.kind === 'habit').flatMap((r) => r.done);
  const weights = weightsByDate(useList('weight'));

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
  // Um risco por dia de treino no ano.
  const year = [...active].filter((d) => d.slice(0, 4) === date.slice(0, 4)).length;
  type Key = keyof ReturnType<typeof totals>;
  const rows = ([
    ['active', 'Dias de treino', fmtInt, on?.treino], ['volume', 'Carga total', (v) => `${fmtInt(v)} kg`, on?.treino], ['km', 'Corrida', (v) => `${fmt1(v)} km`, on?.treino],
    ['sleep', 'Sono médio', dur, on?.sono], ['study', 'Tempo de estudo', dur, on?.estudos], ['food', 'Dias anotados', fmtInt, on?.dieta],
  ] as [Key, string, (v: number) => string, boolean | undefined][]).filter((r) => r[3]);
  const bars = perWeek.slice(0, 8).map((n, i) => {
    const monday = weekOf(addDays(date, -7 * i))[0];
    return { label: i ? `${Number(monday.slice(8))}/${Number(monday.slice(5, 7))}` : 'Agora', value: n, top: String(n) };
  }).reverse();
  const tons = bars.map((bar, i) => {
    const days7 = weekOf(addDays(date, -7 * (7 - i)));
    const kg = done.filter((x) => days7.includes(x.date)).reduce((v, x) => v + (x.metrics?.volumeKg ?? 0), 0);
    return { label: bar.label, value: kg, top: kg ? fmt1(kg / 1000) : '–' };
  });
  const weight = weights[weights.length - 1];
  const records = Object.entries(bests(done.flatMap((s) => s.sets))).filter(([, b]) => b.weightKg > 0).sort((a, b) => (b[1].rm ?? 0) - (a[1].rm ?? 0)).slice(0, 5);

  return <Hub title="Evolução" main={<>
    {on?.treino ? <>
      <Palco move={year ? 'vencer' : 'terra'} title={year ? `${year} ${year === 1 ? 'treino' : 'treinos'} em ${date.slice(0, 4)}` : 'Nenhum treino neste ano'} note={streak.weeks ? `${streak.weeks} ${streak.weeks === 1 ? 'semana seguida' : 'semanas seguidas'}` : undefined}
        bottom={year ? <View style={{ marginTop: 14 }}><Tally n={year} width={290} size={22} color={colors.onPrimary} /></View> : null} />
      <Muted size={14} style={{ marginVertical: 12 }}>{streak.forgiven ? 'Uma semana parada foi perdoada e a sequência continua.' : `Meta: ${goal} dias por semana. Uma falha a cada quatro semanas não quebra a sequência.`}</Muted>
      {bars.some((x) => x.value) ? <Card><BarChart bars={bars} goal={goal} height={210} /></Card> : null}
      {tons.some((x) => x.value) ? <><Section title="Carga por semana" right={<Muted size={13}>em toneladas</Muted>} /><Card><BarChart bars={tons} height={170} /></Card></> : null}
    </> : null}
    <Gap h={24} />
  </>} detail={<>
    <Row style={{ flexWrap: 'wrap', gap: 6 }}>{PERIODS.map(([n, label]) => <Chip key={n} label={label} active={n === days} onPress={() => setDays(n)} />)}</Row>
    <Gap />
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {rows.filter(([key]) => now[key] || before[key]).map(([key, label, format]) => (
        <View key={key} style={{ flexGrow: 1, flexBasis: '45%' }}><Tile icon={ICON[key]} title={label} value={now[key] ? format(now[key]) : '–'} note={before[key] ? `antes: ${format(before[key])}` : undefined} /></View>
      ))}
    </View>
    {!rows.some(([key]) => now[key] || before[key]) ? <Muted>Nada anotado neste período. O que você registrar aparece aqui.</Muted> : null}
    {on?.treino && records.length ? <><Section title="Recordes" />
      {records.map(([name, b]) => <Row key={name} style={{ gap: 12, minHeight: 70, borderBottomWidth: 1, borderColor: colors.border }}><ExerciseThumb name={name} size={56} />
        <Txt weight="semibold" style={{ flex: 1 }}>{name}</Txt><Txt size={20} num>{fmt1(b.weightKg)} kg<Muted size={13}> × {b.reps}</Muted></Txt></Row>)}</> : null}
    {tracking ? <><Gap h={24} /><Constancia date={date} entries={[done.map((s) => s.date), studies.map((s) => s.date), habits]} /></> : null}
    <Section title="Detalhes" />
    <SwitchRow label="Sequências e pontos" note="Mostra sua constância por área nesta tela" value={!!tracking} onChange={(enabled) => savePrefs({ settings: { constancia: { ...useStore.getState().data.settings.main?.constancia, enabled } } })} />
    <LinkRow title="Peso" note={weight ? `${fmt1(weight.kg)} kg no último registro` : 'Registrar o primeiro peso'} icon="trending-up-outline" to="/progresso" />
    <LinkRow title="Desafios" note="Metas com prazo, contadas sozinhas" icon="flag-outline" to="/desafios" />
    <LinkRow title="Medidas" note="Cintura, braço, coxa e outras" icon="body-outline" to="/medidas" />
    {on?.sono ? <LinkRow title="Sono" note="Horas e regularidade" icon="moon-outline" to="/sono" /> : null}
  </>} />;
}
