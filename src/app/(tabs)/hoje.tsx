import React from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { nowBlock } from '@/engines';
import type { EnergyLevel } from '@/engines/readiness';
import { consumedOn, templateForDay } from '@/state/plan';
import { putWithUndo, useList, useStore } from '@/state/store';
import { dur, fmt1, fmtInt, greeting, hm, longDate, weekOf, weekdayOf } from '@/state/time';
import { Columns } from '@/ui/layout/Columns';
import { HubBar, LinkRow } from '@/ui/layout/Hub';
import { Reveal } from '@/ui/motion';
import { Timeline } from '@/ui/Timeline';
import { exerciseByName } from '@/state/catalog';
import { Figure } from '@/ui/figure';
import { PyreEmpty, PyreHero, type Mood } from '@/ui/mascot';
import { RingRow, type RingItem } from '@/ui/Ring';
import { WeekStrip } from '@/ui/WeekStrip';
import { fitTitle, Bar, Button, Card, Gap, ListItem, Muted, Row, Screen, Section, Txt } from '@/ui/components';
import { openBlock, setBlockStatus, useDayPlan, useNow, useSleepState } from '@/ui/hooks';
import { Mark } from '@/ui/Caneta';
import { useTraining } from '@/ui/training';
import { colors, radius } from '@/ui/theme';

const ENERGY: [EnergyLevel, string][] = [[1, 'Com cansaço'], [2, 'Normal'], [3, 'Com energia']];

const MOOD: Partial<Record<string, Mood>> = { refeicao: 'feliz', estudo: 'curioso', sono: 'sono', revisao: 'pensando', evento: 'escuta' };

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
  const water = useStore((s) => s.data.water[now.date]);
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
  const curTitle = (cur?.title ?? '').replace(/^Treino \w · /, '').replace(' — ', ' · ');
  const first = cur?.kind === 'treino' ? exerciseByName(templateForDay(now.date, profile).template?.exercises[0]?.name ?? '') : undefined;
  const late = blocks.some((b) => b.status === 'pendente' && !b.fixed && b.start + b.durationMin <= now.min);

  const ml = water?.ml ?? 0;
  const studyPlan = blocks.filter((b) => b.kind === 'estudo').reduce((a, b) => a + b.durationMin, 0);
  const studied = studies.filter((x) => x.date === now.date).reduce((a, x) => a + x.minutes, 0);
  const slept = sleep?.night?.minutes ?? 0;
  const rings = ([
    on.treino && { icon: 'barbell', label: 'Treinos', value: `${training.perWeek[0]}`, note: `de ${training.goal} na semana`, part: training.perWeek[0] / training.goal },
    on.dieta && { icon: 'restaurant', label: 'Calorias', value: fmtInt(eaten.kcal), note: `de ${fmtInt(g.kcal)}`, part: eaten.kcal / g.kcal },
    on.dieta && { icon: 'water', label: 'Água', value: `${fmt1(ml / 1000)} L`, note: `de ${fmt1(g.waterMl / 1000)} L`, part: ml / g.waterMl },
    on.sono && { icon: 'moon', label: 'Sono', value: slept ? dur(slept) : '–', note: `de ${dur(settings.sleepGoalMin)}`, part: slept / settings.sleepGoalMin },
    on.estudos && { icon: 'book', label: 'Estudos', value: `${studied} min`, note: studyPlan ? `de ${studyPlan} min` : 'hoje', part: studyPlan ? studied / studyPlan : 0 },
  ] as (RingItem | false)[]).filter((x) => !!x).slice(0, 4);

  return (
    <Screen>
      <HubBar title={`${greeting(now.min)}, ${profile.name.split(' ')[0]}`} note={longDate(now.date)} />
      <WeekStrip days={week} today={now.date} planned={(d) => on.treino && profile.trainingDays.includes(weekdayOf(d))} done={(d) => training.days.has(d)} />
      <Gap h={18} />
      <RingRow items={rings} />
      <Gap h={20} />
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
          <Card>
            {cur ? <>
              <Row style={{ gap: 8 }}>
                <View style={{ backgroundColor: isNow ? colors.accent : colors.surface3, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 5 }}>
                  <Txt size={13} weight="bold" num color={isNow ? colors.onPrimary : colors.text}>{isNow ? 'Agora' : (nb.startsInMin ?? 60) < 60 ? `Em ${nb.startsInMin} min` : `Às ${hm(cur.start)}`}</Txt>
                </View>
                <Muted size={14} num>{hm(cur.start)} – {hm(cur.start + cur.durationMin)}</Muted>
              </Row>
              <Row style={{ minHeight: 170, gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Mark style={{ alignSelf: 'flex-start' }}><Txt size={fitTitle(curTitle, 30)} weight="bold">{curTitle}</Txt></Mark>
                  <Muted num style={{ marginTop: 16 }}>{[cur.subtitle === `${cur.durationMin} min` ? null : cur.subtitle, `${cur.durationMin} min`, cur.fixed && 'horário fixo'].filter(Boolean).join(' · ')}</Muted>
                </View>
                {first ? <Figure move={first.key} size={170} /> : <PyreHero mood={MOOD[cur.kind]} size={130} />}
              </Row>
              {isNow && <View style={{ marginTop: 8 }}><Bar value={(now.min - cur.start) / cur.durationMin} /></View>}
              <Row style={{ gap: 10, marginTop: 18 }}>
                <Button title={cur.status === 'em_andamento' ? 'Continuar' : 'Iniciar'} icon="play" flex onPress={() => { setBlockStatus(now.date, cur.id, 'em_andamento', `${cur.title} iniciado.`); openBlock(cur); }} />
                <Button title="Já fiz" variant="light" onPress={() => setBlockStatus(now.date, cur.id, 'feito', `${cur.title} concluído.`)} />
              </Row>
            </> : <Row style={{ gap: 8 }}>
              <View style={{ flex: 1 }}><Txt size={30} weight="hand">Nada mais por hoje</Txt>
                <Muted style={{ marginTop: 6 }}>{late ? 'Alguns blocos passaram do horário. Dá para remarcar abaixo.' : 'O resto do dia está livre.'}</Muted></View>
              <PyreHero mood="sono" size={110} />
            </Row>}
          </Card>
        </Reveal>
        {on.treino && sleep && sleep.readiness.level !== 'normal' ? (
          <ListItem title={sleep.readiness.message} subtitle="Ver opção mais leve" onPress={() => router.push('/treino')} />
        ) : null}

        <Section title="Seu dia" right={blocks.some((b) => b.status === 'pendente' && !b.fixed)
          ? <Button title="Remarcar" variant={late ? 'outline' : 'ghost'} small onPress={() => router.push('/replan')} /> : null} />
        <Gap h={8} />
        {blocks.length === 0 ? <PyreEmpty mood="pensando">Nada planejado para hoje.</PyreEmpty>
          : <Timeline blocks={blocks} nowMin={now.min} currentId={cur?.id} isNow={isNow} onOpen={openBlock} />}
      </>} detail={<>
        <Section title="Mais" />
        {on.sono && <LinkRow title="Sono" note={slept ? `${dur(slept)} na última noite` : 'Anotar a última noite'} icon="moon-outline" to="/sono" />}
        {on.estudos && <LinkRow title="Estudos" note={`${fmtInt(studyMin)} min nesta semana`} icon="book-outline" to="/estudos" />}
        <LinkRow title="Tarefas e hábitos" note={routines.length ? `${routines[0].title}${routines.length > 1 ? ` e mais ${routines.length - 1}` : ''}` : 'Tudo em dia'} icon="checkbox-outline" to="/planejamento" />
        {on.agenda && <LinkRow title="Agenda" icon="calendar-outline" to="/agenda" />}
        <LinkRow title="Avisos" icon="notifications-outline" to="/avisos" />
      </>} />
    </Screen>
  );
}
