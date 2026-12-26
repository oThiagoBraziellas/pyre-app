import React from 'react';
import { useList, useStore } from '@/state/store';
import { consumedOn } from '@/state/plan';
import { fmtInt, weekOf, dur } from '@/state/time';
import { Hub, LinkRow } from '@/ui/layout/Hub';
import { useNow } from '@/ui/hooks';
import { Bar, Gap, Muted, Section, Txt } from '@/ui/components';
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
  const volume = training.reduce((a, s) => a + (s.metrics?.volumeKg ?? 0), 0);
  return <Hub title="Corpo" main={<>
    {modules.treino && <>
      <Section title="Treino na semana" />
      <Txt num weight="semibold" size={30}>{training.length}<Muted size={15}>  de {profile.trainingDays.length} sessões</Muted></Txt>
      <Gap h={10} /><Bar value={training.length / Math.max(profile.trainingDays.length, 1)} />
      <Gap h={10} /><Muted size={13} num>{volume ? `${fmtInt(volume)} kg de volume registrado` : 'Nenhuma série registrada ainda'}</Muted><Gap />
    </>}
    {modules.treino && <LinkRow title="Treino" note="Fichas e sessões" icon="barbell-outline" to="/treino" />}
    {modules.sono && <LinkRow title="Sono e recuperação" note={slept ? dur(slept.minutes) + ' na última noite' : 'Registrar noite'} icon="moon-outline" to="/sono" />}
    <LinkRow title="Evolução do peso" note="Peso atual e projeção" icon="analytics-outline" to="/progresso" />
  </>} detail={<>
    {modules.dieta && <>
      <Section title="Alimentação hoje" />
      <Energy kcal={consumedOn(date).kcal} goal={goals.kcal} /><Gap />
      <LinkRow title="Alimentação" note="Macros, refeições e água" icon="restaurant-outline" to="/dieta" />
      <LinkRow title="Registrar refeição" icon="add-circle-outline" to="/dieta/registrar" />
      <LinkRow title="Plano e compras" icon="basket-outline" to="/dieta/plano" />
    </>}
    <LinkRow title="Escolher módulos" icon="options-outline" to="/perfil" />
  </>} />;
}
