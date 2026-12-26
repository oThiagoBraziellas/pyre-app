import React from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { nowBlock } from '@/engines';
import type { EnergyLevel } from '@/engines/readiness';
import { consumedOn } from '@/state/plan';
import { putWithUndo, useList, useStore } from '@/state/store';
import { dur, fmtInt, greeting, hm, longDate, weekOf, weekdayOf } from '@/state/time';
import { Columns } from '@/ui/layout/Columns';
import { HubActions, LinkRow } from '@/ui/layout/Hub';
import { Reveal } from '@/ui/motion';
import { Timeline } from '@/ui/Timeline';
import { WeekStrip } from '@/ui/WeekStrip';
import { Bar, Button, Card, Gap, Icon, ListItem, Muted, Row, Screen, Section, TopBar, Txt } from '@/ui/components';
import { openBlock, setBlockStatus, useDayPlan, useNow, useSleepState } from '@/ui/hooks';
import { streakLabel, useTraining } from '@/ui/training';
import { colors, radius } from '@/ui/theme';

const ENERGY: [EnergyLevel, string][] = [[1, 'Com cansaço'], [2, 'Normal'], [3, 'Com energia']];

export default function Hoje() {
  const now = useNow();
  const profile = useStore((s) => s.data.profile.me);
  const settings = useStore((s) => s.data.settings.main);
  const checkin = useStore((s) => s.data.checkins[now.date]);
  const plan = useDayPlan(now.date);
  const sleep = useSleepState();
  const training = useTraining(now.date);
  const studies = useList('study_sessions');
  useStore((s) => s.data.meals);
  const routines = useList('routines').filter((r) => !r.paused && (r.kind === 'task' ? !r.done.length : !r.done.includes(now.date)));
  if (!profile || !settings) {
    return <Screen><Gap h={40} /><Txt>Perfil não encontrado.</Txt><Gap /><Button title="Configurar" onPress={() => router.replace('/onboarding')} /></Screen>;
  }

  const on = settings.modules;
  const week = weekOf(now.date);
  const studyMin = studies.filter((x) => week.includes(x.date)).reduce((a, x) => a + x.minutes, 0);
  const blocks = plan?.blocks ?? [];
  const nb = nowBlock(blocks, now.min, 1440);
  const cur = nb.block;
  const isNow = nb.state === 'agora';
  const eaten = consumedOn(now.date);
  const g = settings.goals;
  const late = blocks.some((b) => b.status === 'pendente' && !b.fixed && b.start + b.durationMin <= now.min);

  return (
    <Screen>
      <TopBar title={`${greeting(now.min)}, ${profile.name.split(' ')[0]}`} note={longDate(now.date)} right={<HubActions />} />
      <Columns main={<>
        {on.sono && !checkin && now.min < 14 * 60 ? (
          <Card style={{ marginBottom: 12 }}>
            <Txt size={18} weight="semibold">Como você acordou?</Txt>
            <Row style={{ gap: 8, marginTop: 14 }}>
              {ENERGY.map(([value, label]) => (
                <Pressable key={value} accessibilityRole="button" onPress={() => putWithUndo('checkins', { id: now.date, energy: value }, 'Anotado.')}
                  style={({ pressed }) => ({ flex: 1, minHeight: 48, paddingHorizontal: 6, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? colors.borderStrong : colors.surface3 })}>
                  <Txt size={14} weight="medium" center>{label}</Txt>
                </Pressable>
              ))}
            </Row>
            {!sleep?.night ? <Pressable accessibilityRole="button" onPress={() => router.push('/sono')} style={{ minHeight: 44, justifyContent: 'flex-end' }}><Muted size={14}>Anotar horas de sono</Muted></Pressable> : null}
          </Card>
        ) : null}

        <Reveal>
          <Card style={{ padding: 22 }}>
            {cur ? <>
              <Row style={{ gap: 8 }}>
                {isNow && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent }} />}
                <Txt size={14} weight="medium" num color={isNow ? colors.accent : colors.textMuted} style={{ flex: 1 }}>
                  {isNow ? 'Agora' : (nb.startsInMin ?? 60) < 60 ? `Em ${nb.startsInMin} min` : `Às ${hm(cur.start)}`}
                </Txt>
                <Muted size={14} num>{hm(cur.start)} – {hm(cur.start + cur.durationMin)}</Muted>
              </Row>
              <Txt size={34} weight="bold" style={{ marginTop: 12 }}>{cur.title.replace(/^Treino \w · /, '').replace(' — ', ' · ')}</Txt>
              <Muted num style={{ marginTop: 4 }}>{[cur.subtitle === `${cur.durationMin} min` ? null : cur.subtitle, `${cur.durationMin} min`, cur.fixed && 'horário fixo'].filter(Boolean).join(' · ')}</Muted>
              {isNow && <View style={{ marginTop: 18 }}><Bar value={(now.min - cur.start) / cur.durationMin} /></View>}
              <Row style={{ gap: 8, marginTop: 22 }}>
                <Button title={cur.status === 'em_andamento' ? 'Continuar' : 'Iniciar'} flex onPress={() => { setBlockStatus(now.date, cur.id, 'em_andamento', `${cur.title} iniciado.`); openBlock(cur); }} />
                <Button title="Já fiz" variant="outline" onPress={() => setBlockStatus(now.date, cur.id, 'feito', `${cur.title} concluído.`)} />
              </Row>
            </> : <>
              <Txt size={24} weight="semibold">Nada mais por hoje</Txt>
              <Muted>{late ? 'Alguns blocos passaram do horário. Dá para remarcar abaixo.' : 'O resto do dia está livre.'}</Muted>
            </>}
          </Card>
        </Reveal>
        {on.treino && sleep && sleep.readiness.level !== 'normal' ? (
          <ListItem title={sleep.readiness.message} subtitle="Ver opção mais leve" onPress={() => router.push('/treino')} />
        ) : null}

        <Section title="Seu dia" right={blocks.some((b) => b.status === 'pendente' && !b.fixed)
          ? <Button title="Remarcar" variant={late ? 'outline' : 'ghost'} small onPress={() => router.push('/replan')} /> : null} />
        <Gap h={8} />
        {blocks.length === 0 ? <Muted>Nenhum bloco planejado.</Muted>
          : <Timeline blocks={blocks} nowMin={now.min} currentId={cur?.id} isNow={isNow} onOpen={openBlock} />}
      </>} detail={<>
        {on.treino && <>
          <Section title={streakLabel(training.streak)} right={<Muted size={14} num>{training.perWeek[0]} de {training.goal} na semana</Muted>} />
          <WeekStrip days={week} today={now.date} planned={(d) => profile.trainingDays.includes(weekdayOf(d))} done={(d) => training.days.has(d)} />
          {training.streak.forgiven ? <Muted size={13}>Uma semana parada foi perdoada. A sequência continua.</Muted> : null}
        </>}
        <Section title="Registros rápidos" />
        {on.dieta && <ListItem left={<Icon name="restaurant-outline" color={colors.textMuted} />} title="Comida" subtitle={`${Math.round(eaten.proteinG)} de ${g.proteinG} g de proteína · ~${fmtInt(eaten.kcal)} kcal`} onPress={() => router.push('/dieta')} />}
        {on.sono && <ListItem left={<Icon name="moon-outline" color={colors.textMuted} />} title="Sono" subtitle={sleep?.night ? `${dur(sleep.night.minutes)} na última noite` : 'Anotar a última noite'} onPress={() => router.push('/sono')} />}
        {on.estudos && <ListItem left={<Icon name="book-outline" color={colors.textMuted} />} title="Estudos" subtitle={`${fmtInt(studyMin)} min nesta semana`} onPress={() => router.push('/estudos')} />}
        <LinkRow title="Tarefas e hábitos" note={routines.length ? `${routines[0].title}${routines.length > 1 ? ` e mais ${routines.length - 1}` : ''}` : 'Tudo em dia'} icon="checkbox-outline" to="/planejamento" />
        {on.agenda && <LinkRow title="Agenda" icon="calendar-outline" to="/agenda" />}
        <LinkRow title="Avisos" icon="notifications-outline" to="/avisos" />
      </>} />
    </Screen>
  );
}
