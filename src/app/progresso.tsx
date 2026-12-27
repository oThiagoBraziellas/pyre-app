import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { goBack } from '@/ui/nav';
import { memoryOf, projectWeight, rateFor, weightTrend } from '@/engines';
import { weightsByDate } from '@/engines/health';
import { consumedOn } from '@/state/plan';
import { putWithUndo, useList, useStore } from '@/state/store';
import { fmt1, fmtInt, todayISO } from '@/state/time';
import { LineChart } from '@/ui/charts';
import { Button, Field, Gap, Icon, ListItem, Muted, Row, Screen, Section, Sheet, TopBar, Txt } from '@/ui/components';

export default function Progresso() {
  const profile = useStore((s) => s.data.profile.me);
  const weights = weightsByDate(useList('weight'));
  const sessions = useList('sessions').filter((s) => s.date === todayISO() && s.endedAt);
  const meals = useList('meals').filter((m) => m.date === todayISO());
  const reviews = useList('cards').filter((c) => memoryOf(c).reps > 0);
  const [open, setOpen] = useState(false);
  const [kg, setKg] = useState('');
  useStore((s) => s.data.meals);
  if (!profile) return null;
  const current = weights[weights.length - 1]?.kg ?? profile.weightKg ?? 0;
  const target = profile.targetWeightKg ?? current;
  const rate = rateFor(current, target);
  const proj = profile.bodyKnown === false || !current ? [] : projectWeight(current, target).map((p) => p.weightKg);
  const hi = Math.max(...proj); const lo = Math.min(...proj);
  const eaten = consumedOn(todayISO()).kcal;
  const shown = weights.slice(-30);
  const trend = weights.length > 3 ? weightTrend(weights).slice(-30) : undefined;
  const burned = sessions.reduce((a, s) => a + (s.metrics?.kcalEst ?? 0), 0);
  const templates = useStore.getState().data.templates;

  return (
    <Screen>
      <TopBar scene="balanca" title="Peso" onBack={() => goBack('/evolucao')} right={<Button title="Registrar" icon="add" variant="light" small onPress={() => setOpen(true)} />} />
      {current ? <Txt size={56} weight="bold" num>{fmt1(current)}<Muted size={18}> kg</Muted></Txt> : null}
      <Muted num>{weights.length > 1 ? `${fmt1(Math.abs(current - weights[0].kg))} kg ${current < weights[0].kg ? 'a menos' : 'a mais'} desde ${weights[0].date.split('-').reverse().join('/')}` : 'Uma pesagem por semana, no mesmo horário, já basta.'}</Muted>
      {weights.length > 1 ? <LineChart values={shown.map((w) => w.kg)} trend={trend} height={170} startLabel={fmt1(shown[0].kg)} endLabel={fmt1(current)} /> : null}
      {trend ? <Muted size={13} num style={{ marginTop: 8 }}>Linha tracejada: média de 7 dias, {fmt1(trend[trend.length - 1])} kg. Ela suaviza a variação de um dia para o outro.</Muted> : null}
      {proj.length > 1 ? <>
        <Section title="Até a meta" />
        <LineChart values={proj} height={170} yLabels={[fmt1(hi), fmt1((hi + lo) / 2), fmt1(lo)]} endLabel={`${fmt1(target)} kg`} />
        <Muted size={13} style={{ marginTop: 8 }} num>Cerca de {proj.length - 1} semanas a {fmt1(rate)} kg por semana. É uma simulação, não uma previsão clínica.</Muted>
      </> : null}
      <Section title="Hoje" />
      <Row style={{ gap: 16 }}>
        <View style={{ flex: 1 }}><Muted size={13}>Ingerido</Muted><Txt size={20} weight="semibold" num>{fmtInt(eaten)} kcal</Txt></View>
        <View style={{ flex: 1 }}><Muted size={13}>Gasto estimado no treino</Muted><Txt size={20} weight="semibold" num>{fmtInt(burned)} kcal</Txt></View>
      </Row>
      <Section title="Atividades" />
      {sessions.map((s) => <ListItem key={s.id} left={<Icon name="barbell-outline" />} title={`Treino ${templates[s.templateId]?.letter ?? ''} · ${Math.round((s.metrics?.durationSec ?? 0) / 60)} min`} right={<Muted>Concluído ›</Muted>} onPress={() => router.push(`/treino/resumo/${s.id}`)} />)}
      {meals.map((m) => <ListItem key={m.id} left={<Icon name="restaurant-outline" />} title={m.title} subtitle={`${fmtInt(m.items.reduce((a, i) => a + (i.food.kcal * i.grams) / 100, 0))} kcal`} onPress={() => router.push('/dieta')} />)}
      {reviews.length ? <ListItem left={<Icon name="albums-outline" />} title={`Revisão · ${reviews.length} ${reviews.length === 1 ? 'cartão' : 'cartões'} em ciclo`} onPress={() => router.push('/estudos')} /> : null}
      {!sessions.length && !meals.length ? <Muted>Sem atividades registradas hoje.</Muted> : null}
      <Sheet visible={open} onClose={() => setOpen(false)}>
        <Txt size={20} weight="semibold">Registrar peso</Txt>
        <Gap />
        <Field value={kg} onChangeText={setKg} placeholder="Peso (kg)" keyboardType="decimal-pad" autoFocus />
        <Gap />
        <Button title="Salvar" disabled={!(Number(kg.replace(',', '.')) > 30)} onPress={() => {
          putWithUndo('weight', { id: todayISO(), date: todayISO(), kg: Number(kg.replace(',', '.')) }, 'Peso registrado.');
          setOpen(false); setKg('');
        }} />
      </Sheet>
    </Screen>
  );
}
