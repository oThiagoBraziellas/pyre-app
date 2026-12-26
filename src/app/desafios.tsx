import React from 'react';
import { View } from 'react-native';
import { CHALLENGES, challengeProgress, type Challenge, type Entry, type Measure } from '@/engines';
import { onePerDate } from '@/engines/health';
import { putWithUndo, useList, useStore } from '@/state/store';
import { fmt1, todayISO } from '@/state/time';
import { Bar, Button, Card, Muted, Row, Screen, Section, TopBar, Txt } from '@/ui/components';
import { MoveThumb } from '@/ui/figure';
import type { MoveKey } from '@/ui/figure/frames';
import { goBack } from '@/ui/nav';
import { Palco } from '@/ui/Palco';

const ART: Record<Measure, MoveKey> = { treinos: 'supino', series: 'rosca-direta', km: 'corrida', noites: 'ponte-gluteo', estudo: 'borboleta', refeicoes: 'caminhada-fazendeiro' };
const PILLAR = { treinos: 'treino', series: 'treino', km: 'treino', noites: 'sono', estudo: 'estudos', refeicoes: 'dieta' } as const;

export default function Desafios() {
  const settings = useStore((s) => s.data.settings.main);
  const sessions = useList('sessions').filter((s) => s.endedAt);
  const runs = useList('runs'); const meals = useList('meals'); const studies = useList('study_sessions');
  const nights = [...onePerDate(useList('sleep')).values()];
  if (!settings) return null;
  const today = todayISO();
  const entries: Entry[] = [
    ...[...new Set([...sessions, ...runs].map((s) => s.date))].map((date) => ({ date, measure: 'treinos' as const, value: 1 })),
    ...sessions.map((s) => ({ date: s.date, measure: 'series' as const, value: s.sets.filter((x) => x.done).length })),
    ...runs.map((r) => ({ date: r.date, measure: 'km' as const, value: r.metrics.distanceM / 1000 })),
    ...nights.filter((n) => n.minutes >= settings.sleepGoalMin).map((n) => ({ date: n.date, measure: 'noites' as const, value: 1 })),
    ...studies.map((s) => ({ date: s.date, measure: 'estudo' as const, value: s.minutes / 60 })),
    ...[...new Set(meals.map((m) => m.date))].map((date) => ({ date, measure: 'refeicoes' as const, value: 1 })),
  ];
  const mine = (settings.challenges ?? []).flatMap((m) => { const c = CHALLENGES.find((x) => x.id === m.id); return c ? [{ c, ...challengeProgress(c, m.from, entries, today) }] : []; });
  const save = (list: NonNullable<typeof settings.challenges>, text: string) => putWithUndo('settings', { ...settings, challenges: list }, text);
  const without = (c: Challenge) => (settings.challenges ?? []).filter((x) => x.id !== c.id);
  const free = CHALLENGES.filter((c) => settings.modules[PILLAR[c.measure]] && !mine.some((m) => m.c.id === c.id));
  return <Screen>
    <TopBar title="Desafios" onBack={() => goBack('/evolucao')} />
    <Palco move="vencer" title={mine.some((m) => m.state === 'andando') ? 'Um dia de cada vez' : 'Escolha um desafio'} note="Conta sozinho com o que você registra" art={150} />
    {mine.length ? <Section title="Os seus" /> : null}
    {mine.map(({ c, value, part, left, state }) => <Card key={c.id} style={{ marginBottom: 12 }}>
      <Row style={{ gap: 14 }}><MoveThumb move={ART[c.measure]} size={60} /><View style={{ flex: 1 }}><Txt size={17} weight="semibold">{c.title}</Txt>
        <Muted size={14} num>{state === 'feito' ? 'Feito!' : state === 'acabou' ? 'O prazo acabou' : `${left} ${left === 1 ? 'dia' : 'dias'} para terminar`}</Muted></View><Txt size={24} num>{value % 1 ? fmt1(value) : value}<Muted size={14}> de {c.goal}</Muted></Txt></Row>
      <View style={{ marginVertical: 12 }}><Bar value={part} height={12} /></View>
      <Row style={{ gap: 8 }}>{state === 'andando' ? <Button title="Sair" variant="ghost" small onPress={() => save(without(c), 'Você saiu do desafio.')} />
        : <><Button title="De novo" variant="outline" small onPress={() => save([...without(c), { id: c.id, from: today }], 'Começou de novo hoje.')} /><Button title="Tirar" variant="ghost" small onPress={() => save(without(c), 'Desafio retirado.')} /></>}</Row>
    </Card>)}
    {free.length ? <Section title="Para começar" /> : null}
    {free.map((c) => <Card key={c.id} style={{ marginBottom: 10, paddingVertical: 12 }}><Row style={{ gap: 14 }}><MoveThumb move={ART[c.measure]} size={52} /><Txt weight="semibold" style={{ flex: 1 }}>{c.title}</Txt>
      <Button title="Entrar" variant="outline" small onPress={() => save([...(settings.challenges ?? []), { id: c.id, from: today }], 'Começa hoje.')} /></Row></Card>)}
  </Screen>;
}
