import React, { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { bests, oneRepMax, trocas } from '@/engines';
import { amount, exerciseByKey, estimateMinutes, MOVES, toMove, toPlanExercise } from '@/state/catalog';
import { putWithUndo, useList, useStore } from '@/state/store';
import { fmt1 } from '@/state/time';
import { LineChart } from '@/ui/charts';
import { Button, Card, Chip, Gap, ListItem, Muted, Row, Screen, Section, Sheet, Tile, TopBar, Txt } from '@/ui/components';
import { ExerciseDemonstration, ExerciseThumb } from '@/ui/figure';
import { PyreEmpty, PyreSays } from '@/ui/mascot';
import { goBack } from '@/ui/nav';
import { colors } from '@/ui/theme';

export default function Exercicio() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const e = exerciseByKey(key);
  const sessions = useList('sessions');
  const templates = useList('templates').sort((a, b) => a.letter.localeCompare(b.letter));
  const body = useStore((s) => s.data.profile.me?.weightKg);
  const [adding, setAdding] = useState(false);
  if (!e) return <Screen><TopBar title="Exercício" onBack={() => goBack('/treino/biblioteca')} /><PyreEmpty move="procurar">Este exercício não existe mais no catálogo.</PyreEmpty></Screen>;
  const swaps = trocas(toMove(e), MOVES).map((k) => exerciseByKey(k)!);
  const history = sessions.filter((s) => s.endedAt).map((s) => ({ s, sets: s.sets.filter((x) => x.done && x.name === e.name) })).filter((h) => h.sets.length).sort((a, b) => a.s.startedAt - b.s.startedAt);
  const best = bests(history.flatMap((h) => h.sets))[e.name];
  const force = history.map((h) => Math.max(...h.sets.map((x) => oneRepMax(x.weightKg, x.reps) ?? 0))).filter(Boolean).slice(-12);
  const line = (x: { weightKg: number; reps: number }) => `${x.weightKg ? `${x.weightKg.toLocaleString('pt-BR')} kg × ` : ''}${amount(e.name, x.reps, !!x.weightKg)}`;
  return (
    <Screen footer={<Button title="Adicionar a uma ficha" icon="add" onPress={() => setAdding(true)} />}>
      <TopBar title={e.name} onBack={() => goBack('/treino/biblioteca')} />
      <ExerciseDemonstration name={e.name} />
      <Row style={{ gap: 8, flexWrap: 'wrap', marginTop: 14 }}>{[e.muscle, e.equip, e.compound ? 'Vários músculos' : 'Um músculo'].map((l) => <Chip key={l} label={l} />)}</Row>
      <Section title="Como fazer" />
      {e.steps.map((s, i) => <Row key={s} style={{ gap: 14, alignItems: 'flex-start', paddingVertical: 10 }}>
        <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: colors.surface3, alignItems: 'center', justifyContent: 'center' }}><Txt weight="bold" num>{i + 1}</Txt></View>
        <Txt size={16} style={{ flex: 1, paddingTop: 3 }}>{s}</Txt></Row>)}
      <PyreSays mood="surpreso" note={e.mistake} style={{ marginTop: 10 }}>Erro comum</PyreSays>
      {swaps.length ? <><Section title="Aparelho ocupado? Troque por" />
        {swaps.map((x) => <ListItem key={x.key} left={<ExerciseThumb name={x.name} size={52} />} title={x.name} subtitle={x.equip} onPress={() => router.push(`/treino/exercicio/${x.key}`)} />)}</> : null}
      <Section title="Seu histórico" />
      {!best ? <Muted>As séries que você concluir aparecem aqui.</Muted> : <>
        <Row style={{ gap: 12, alignItems: 'stretch' }}>
          <Tile icon="trophy" title="Melhor série" value={line(best)} />
          {best.rm ? <Tile icon="flash" title="Força máxima" value={`${fmt1(best.rm)} kg`} note={body ? `${(best.rm / body).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} vezes o seu peso, estimada` : 'estimada, 1 repetição'} /> : null}
        </Row>
        {force.length > 1 ? <Card style={{ marginTop: 12 }}><Txt weight="semibold">Força estimada por treino</Txt><LineChart values={force} startLabel={fmt1(force[0])} endLabel={`${fmt1(force[force.length - 1])} kg`} /></Card> : null}
        <Gap />
        {history.slice(-5).reverse().map(({ s, sets }) => <ListItem key={s.id} title={s.date.split('-').reverse().join('/')} subtitle={sets.map(line).join(' · ')} />)}
      </>}
      <Sheet visible={adding} onClose={() => setAdding(false)}>
        <Txt size={22} weight="bold">Em qual ficha?</Txt><Gap />
        {templates.map((t) => <ListItem key={t.id} title={`${t.letter} · ${t.title}`} subtitle={`${t.exercises.length} exercícios`} onPress={() => {
          const exercises = [...t.exercises, toPlanExercise(e)];
          putWithUndo('templates', { ...t, exercises, muscles: [...new Set(exercises.map((x) => x.muscle))], estMin: estimateMinutes(exercises) }, `${e.name} entrou na ficha ${t.letter}.`);
          setAdding(false);
        }} />)}
      </Sheet>
    </Screen>
  );
}
