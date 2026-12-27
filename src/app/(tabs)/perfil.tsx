import React, { useEffect } from 'react';
import { refreshPending } from '@/integration/sync';
import { useStore } from '@/state/store';
import { dur, fmtInt, todayISO } from '@/state/time';
import { Carteira, figureFor } from '@/ui/Carteira';
import { Gap, Screen, Txt } from '@/ui/components';
import { LinkRow } from '@/ui/layout/Hub';
import { SyncNotice } from '@/ui/settings';
import { useSocial } from '@/ui/social/state';
import { useTraining } from '@/ui/training';

/** Quem a pessoa é e como ela vai. Ajustes ficam em Configurações; peso e medidas, em Evolução. */
export default function Perfil() {
  const settings = useStore((s) => s.data.settings.main);
  const profile = useStore((s) => s.data.profile.me);
  const studied = useStore((s) => Object.values(s.data.study_sessions).reduce((n, x) => n + x.minutes, 0));
  const training = useTraining(todayISO());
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
    <Txt size={34} weight="display" accessibilityRole="header" style={{ marginTop: 12, marginBottom: 12 }}>Perfil</Txt>
    <SyncNotice />
    <Carteira name={profile.name.split(' ')[0]} tag={on.treino ? 'Atleta' : undefined} move={on.treino ? figureFor(profile) : on.estudos ? 'ler' : 'caminhada'} days={on.treino ? profile.trainingDays : []} stats={stats} />
    <Gap h={14} />
    <LinkRow icon="create-outline" title="Editar perfil" to="/editar-perfil" />
    <LinkRow icon="stats-chart-outline" title="Evolução" to="/evolucao" />
    {social ? <LinkRow icon="people-outline" title="Perfil na comunidade" note={`@${social.handle}`} to={`/pessoa/${social.handle}`} /> : null}
    <LinkRow icon="settings-outline" title="Configurações" to="/configuracoes" />
  </Screen>;
}
