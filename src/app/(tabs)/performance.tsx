import React from 'react';
import { router } from 'expo-router';
import { useList, useStore } from '@/state/store';
import { consumedOn } from '@/state/plan';
import { fmtInt, weekOf, dur } from '@/state/time';
import { Hub, LinkRow } from '@/ui/layout/Hub';
import { useNow } from '@/ui/hooks';
import { Bar, Card, Gap, Muted, Txt } from '@/ui/components';
import { Energy } from '@/ui/Energy';

export default function Performance() {
  const { date } = useNow();
  const settings = useStore(s => s.data.settings.main);
  const profile = useStore(s => s.data.profile.me);
  const week = weekOf(date);
  const training = useList('sessions').filter(s => s.endedAt && week.includes(s.date));
  const slept = useList('sleep').find(s => s.date === date);
  useList('meals');
  if (!settings || !profile) return null;
  const { modules, goals } = settings;
  return <Hub title="Corpo" main={<>
    {modules.treino && <Card highlight onPress={() => router.push('/treino')}>
      <Muted>Treino · esta semana</Muted>
      <Txt num weight="bold" size={36}>{training.length} <Muted>de {profile.trainingDays.length} sessões</Muted></Txt>
      <Gap /><Bar value={training.length / Math.max(profile.trainingDays.length, 1)} />
      <Gap /><Txt>{fmtInt(training.reduce((a, s) => a + (s.metrics?.volumeKg ?? 0), 0))} kg de volume registrado</Txt>
    </Card>}
    {modules.treino && <LinkRow title="Treino" note="Fichas e sessões" icon="barbell-outline" to="/treino" />}
    {modules.sono && <LinkRow title="Sono e recuperação" note={slept ? dur(slept.minutes) + ' na última noite' : 'Registrar noite'} icon="moon-outline" to="/sono" />}
    {(modules.treino || modules.dieta) && <LinkRow title="Evolução do peso" note="Pesagens e projeção" icon="analytics-outline" to="/progresso" />}
  </>} detail={<>
    {modules.dieta && <>
      <Card featured onPress={() => router.push('/dieta')}><Energy kcal={consumedOn(date).kcal} goal={goals.kcal} /></Card>
      <LinkRow title="Alimentação" note="Macros, refeições e água" icon="restaurant-outline" to="/dieta" />
      <LinkRow title="Registrar refeição" icon="add-circle-outline" to="/dieta/registrar" />
      <LinkRow title="Plano e compras" icon="basket-outline" to="/dieta/plano" />
    </>}
    <LinkRow title="Escolher módulos" icon="options-outline" to="/perfil" />
  </>} />;
}
