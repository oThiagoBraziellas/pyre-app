import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { goBack } from '@/ui/nav';
import { projectWeight } from '@/engines';
import { consumedOn } from '@/state/plan';
import { putWithUndo, useList, useStore } from '@/state/store';
import { fmt1, fmtInt, todayISO } from '@/state/time';
import { LineChart } from '@/ui/charts';
import { Button, Field, Gap, Icon, ListItem, Muted, Row, Screen, Section, Sheet, TopBar, Txt } from '@/ui/components';
import { colors } from '@/ui/theme';

export default function Progresso() {
  const profile = useStore((s) => s.data.profile.me);
  const weights = useList('weight').sort((a, b) => a.date.localeCompare(b.date));
  const sessions = useList('sessions').filter((s) => s.date === todayISO() && s.endedAt);
  const meals = useList('meals').filter((m) => m.date === todayISO());
  const reviews = useList('cards').filter((c) => c.sm2.reps > 0);
  const [open, setOpen] = useState(false);
  const [kg, setKg] = useState('');
  useStore((s) => s.data.meals);
  if (!profile) return null;
  const current = weights[weights.length - 1]?.kg ?? profile.weightKg;
  const rate = profile.targetWeightKg < current ? 0.5 : 0.25;
  const proj = projectWeight(current, profile.targetWeightKg, rate).map((p) => p.weightKg);
  const hi = Math.max(...proj); const lo = Math.min(...proj);
  const eaten = consumedOn(todayISO()).kcal;
  const burned = sessions.reduce((a, s) => a + (s.metrics?.kcalEst ?? 0), 0);
  const templates = useStore.getState().data.templates;

  return (
    <Screen>
      <TopBar title="Progresso" onBack={() => goBack('/evolucao')} right={<Button title="Peso" icon="add" variant="outline" small onPress={() => setOpen(true)} />} />
      <View>
        <Muted>Projeção de peso</Muted>
        <Row style={{ gap: 8, marginTop: 4 }}>
          <Txt size={24} weight="semibold" num>{fmt1(current)} kg</Txt><Icon name="arrow-forward" color={colors.textDim} /><Txt size={24} weight="semibold" num>{fmt1(profile.targetWeightKg)} kg</Txt>
        </Row>
        <Muted num size={13}>Ritmo: {current > profile.targetWeightKg ? '-' : '+'}{fmt1(rate)} kg/sem</Muted>
        <Gap h={8} />
        <LineChart values={proj} height={170} yLabels={[fmt1(hi), fmt1((hi + lo) / 2), fmt1(lo)]} endLabel={`${fmt1(profile.targetWeightKg)} kg`} />
        <Muted size={13} style={{ marginTop: 8 }} num>{proj.length - 1} semanas · Simulação semanal, não é previsão clínica</Muted>
      </View>
      <Section title="Balanço de hoje" />
      <Row style={{ gap: 16 }}>
        <View style={{ flex: 1 }}><Muted size={13}>Ingerido</Muted><Txt size={20} weight="semibold" num>{fmtInt(eaten)} kcal</Txt></View>
        <View style={{ flex: 1 }}><Muted size={13}>Queima estimada no treino</Muted><Txt size={20} weight="semibold" num>{fmtInt(burned)} kcal</Txt></View>
      </Row>
      <Section title="Atividades de hoje" />
      {sessions.map((s) => <ListItem key={s.id} left={<Icon name="barbell-outline" />} title={`Treino ${templates[s.templateId]?.letter ?? ''} · ${Math.round((s.metrics?.durationSec ?? 0) / 60)} min`} right={<Muted>Concluído ›</Muted>} onPress={() => router.push(`/treino/resumo/${s.id}`)} />)}
      {meals.map((m) => <ListItem key={m.id} left={<Icon name="restaurant-outline" />} title={m.title} subtitle={`${fmtInt(m.items.reduce((a, i) => a + (i.food.kcal * i.grams) / 100, 0))} kcal`} onPress={() => router.push('/dieta')} />)}
      {reviews.length ? <ListItem left={<Icon name="albums-outline" />} title={`Revisão · ${reviews.length} cartões em ciclo`} onPress={() => router.push('/estudos')} /> : null}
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
