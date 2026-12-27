import React, { useEffect, useMemo } from 'react';
import { router } from 'expo-router';
import { refreshPending } from '@/integration/sync';
import type { Goal } from '@/engines/types';
import { useList, useStore } from '@/state/store';
import { dur, fmtInt, todayISO } from '@/state/time';
import { Carteira, Trimestre } from '@/ui/Carteira';
import { Card, Gap, IconButton, Muted, Row, Screen, Section, Txt } from '@/ui/components';
import { LinkRow } from '@/ui/layout/Hub';
import { SyncNotice } from '@/ui/settings';
import { useSocial } from '@/ui/social/state';
import { useTraining } from '@/ui/training';

const GOAL: Record<Goal, string> = { hipertrofia: 'Ganhar músculo', perda: 'Perder gordura', manutencao: 'Manter o peso', performance: 'Melhorar o desempenho' };

/** Quem a pessoa é e como ela vai. Ajustes ficam em Configurações; peso e medidas, em Evolução. */
export default function Perfil() {
  const settings = useStore((s) => s.data.settings.main);
  const profile = useStore((s) => s.data.profile.me);
  const studies = useList('study_sessions'); const meals = useList('meals'); const nights = useList('sleep');
  const studied = studies.reduce((n, x) => n + x.minutes, 0);
  const today = todayISO();
  const training = useTraining(today);
  // Quantas áreas tiveram registro em cada dia.
  const days = useMemo(() => {
    const out = new Map<string, number>();
    for (const list of [training.days, new Set(studies.map((x) => x.date)), new Set(meals.map((x) => x.date)), new Set(nights.map((x) => x.date))]) for (const d of list) out.set(d, (out.get(d) ?? 0) + 1);
    return out;
  }, [training.days, studies, meals, nights]);
  const social = useSocial((s) => s.me);
  useEffect(() => { void refreshPending(); }, []);
  if (!settings || !profile) return null;
  const on = settings.modules;
  const done = training.done.length + training.runs.length;
  const stats = ([
    on.treino && done > 0 && [done === 1 ? 'treino feito' : 'treinos feitos', String(done)], on.treino && training.streak.weeks > 0 && [training.streak.weeks === 1 ? 'semana seguida' : 'semanas seguidas', String(training.streak.weeks)],
    on.estudos && studied > 0 && ['de estudo', studied >= 60 ? `${Math.floor(studied / 60)} h` : `${studied} min`], on.treino && ['treinos por semana', String(profile.trainingDays.length)], on.dieta && settings.goals.kcal > 0 && ['kcal por dia', fmtInt(settings.goals.kcal)],
    on.sono && ['meta de sono', dur(settings.sleepGoalMin)],
  ] as (false | [string, string])[]).filter((x) => !!x).slice(0, 3);
  return <Screen>
    <Row style={{ marginTop: 6, marginBottom: 14 }}><Txt size={28} weight="bold" accessibilityRole="header" style={{ flex: 1 }}>Perfil</Txt>
      <Row style={{ marginRight: -12 }}><IconButton name="create-outline" label="Editar perfil" onPress={() => router.push('/editar-perfil')} /><IconButton name="settings-outline" label="Configurações" onPress={() => router.push('/configuracoes')} /></Row></Row>
    <SyncNotice />
    <Carteira name={profile.name.split(' ')[0]} note={profile.goal && GOAL[profile.goal]} stats={stats} />
    <Section title="Seu trimestre" right={<Muted size={13}>13 semanas</Muted>} />
    <Card><Trimestre date={today} days={days} /></Card>
    <Gap h={10} />
    <LinkRow icon="trending-up-outline" title="Evolução" note="Peso, cargas e medidas" to="/evolucao" />
    <LinkRow icon="calendar-outline" title="Minha rotina" note="Trabalho, aula, sono e treino" to="/configuracoes/rotina" />
    <LinkRow icon="options-outline" title="Áreas e metas" note="Ligar áreas, mudar metas e a barra" to="/configuracoes/areas" />
    <LinkRow icon="link-outline" title="Conexões" note="Saúde, relógio e automações" to="/conexoes" />
    {social ? <LinkRow icon="people-outline" title="Perfil na comunidade" note={`@${social.handle}`} to={`/pessoa/${social.handle}`} /> : null}
  </Screen>;
}
