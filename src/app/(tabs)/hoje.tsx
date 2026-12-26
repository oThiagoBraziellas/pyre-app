import React from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { nowBlock } from '@/engines';
import type { EnergyLevel } from '@/engines/readiness';
import { consumedOn, templateForDay } from '@/state/plan';
import { putWithUndo, useList, useStore } from '@/state/store';
import { dur, fmtInt, greeting, hm, longDate, weekOf, weekdayOf } from '@/state/time';
import { Columns } from '@/ui/layout/Columns';
import { HubActions, LinkRow } from '@/ui/layout/Hub';
import { Reveal } from '@/ui/motion';
import { Timeline } from '@/ui/Timeline';
import { exerciseByName } from '@/state/catalog';
import { FigureHero } from '@/ui/figure';
import { PyreEmpty, PyreHero, type Mood } from '@/ui/mascot';
import { HotCard, StreakCard } from '@/ui/Fire';
import { Ring } from '@/ui/Ring';
import { fitTitle, Bar, Button, Card, Gap, Icon, ListItem, Muted, Row, Screen, Section, Tile, TopBar, Txt } from '@/ui/components';
import { openBlock, setBlockStatus, useDayPlan, useNow, useSleepState } from '@/ui/hooks';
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
          <HotCard>
            {cur ? <>
              <Row style={{ gap: 8 }}>
                <View style={{ backgroundColor: isNow ? colors.accent : colors.surface3, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 5 }}>
                  <Txt size={13} weight="bold" num color={isNow ? colors.onPrimary : colors.text}>{isNow ? 'Agora' : (nb.startsInMin ?? 60) < 60 ? `Em ${nb.startsInMin} min` : `Às ${hm(cur.start)}`}</Txt>
                </View>
                <Muted size={14} num>{hm(cur.start)} – {hm(cur.start + cur.durationMin)}</Muted>
              </Row>
              <Row style={{ minHeight: 190, gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Txt size={fitTitle(curTitle, 36)} weight="bold">{curTitle}</Txt>
                  <Muted num style={{ marginTop: 6 }}>{[cur.subtitle === `${cur.durationMin} min` ? null : cur.subtitle, `${cur.durationMin} min`, cur.fixed && 'horário fixo'].filter(Boolean).join(' · ')}</Muted>
                </View>
                {first ? <FigureHero move={first.key} muscle={first.muscle} size={176} style={{ marginRight: -10 }} /> : <PyreHero mood={MOOD[cur.kind]} size={170} style={{ marginRight: -10 }} />}
              </Row>
              {isNow && <View style={{ marginTop: 8 }}><Bar value={(now.min - cur.start) / cur.durationMin} /></View>}
              <Row style={{ gap: 10, marginTop: 18 }}>
                <Button title={cur.status === 'em_andamento' ? 'Continuar' : 'Iniciar'} icon="play" flex onPress={() => { setBlockStatus(now.date, cur.id, 'em_andamento', `${cur.title} iniciado.`); openBlock(cur); }} />
                <Button title="Já fiz" variant="light" onPress={() => setBlockStatus(now.date, cur.id, 'feito', `${cur.title} concluído.`)} />
              </Row>
            </> : <Row style={{ minHeight: 190, gap: 8 }}>
              <View style={{ flex: 1 }}><Txt size={32} weight="bold">Nada mais por hoje</Txt>
                <Muted style={{ marginTop: 6 }}>{late ? 'Alguns blocos passaram do horário. Dá para remarcar abaixo.' : 'O resto do dia está livre.'}</Muted></View>
              <PyreHero mood="sono" size={170} />
            </Row>}
          </HotCard>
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
        <View style={{ gap: 12, marginTop: 12 }}>
          {on.treino && <Reveal i={1}><Row style={{ gap: 12, alignItems: 'stretch' }}>
            <StreakCard weeks={training.streak.weeks} style={{ flex: 1 }} onPress={() => router.push('/evolucao')} />
            <Tile icon="barbell" title="Semana" onPress={() => router.push('/treino')} value={<>{training.perWeek[0]}<Muted size={16}> de {training.goal} dias</Muted></>}>
              <Row style={{ gap: 4, marginVertical: 10 }}>{week.map((d) => <View key={d} style={{ flex: 1, height: 26, borderRadius: 8, backgroundColor: training.days.has(d) ? colors.accent : profile.trainingDays.includes(weekdayOf(d)) ? colors.borderStrong : colors.surface3 }} />)}</Row>
            </Tile>
          </Row></Reveal>}
          <Reveal i={2}><Row style={{ gap: 12, alignItems: 'stretch' }}>
            {on.dieta && <Card style={{ flex: 1, alignItems: 'center', padding: 14 }} onPress={() => router.push('/dieta')}>
              <Ring size={116} stroke={11} value={eaten.kcal / g.kcal} to={colors.ember}><Txt size={24} weight="bold" num>{fmtInt(eaten.kcal)}</Txt><Muted size={12}>kcal</Muted></Ring>
              <Txt size={14} weight="medium" style={{ marginTop: 8 }} num>{Math.round(eaten.proteinG)} de {g.proteinG} g prot.</Txt>
            </Card>}
            {on.sono && <Card style={{ flex: 1, overflow: 'hidden', minHeight: 172, justifyContent: 'space-between' }} onPress={() => router.push('/sono')}>
              <View><Txt size={26} weight="bold" num>{sleep?.night ? dur(sleep.night.minutes) : 'Sono'}</Txt><Muted size={13}>{sleep?.night ? 'na última noite' : 'Anotar a última noite'}</Muted></View>
              <PyreHero mood="sono" size={124} color={colors.power} style={{ alignSelf: 'center', marginTop: -34, marginBottom: -12 }} />
            </Card>}
          </Row></Reveal>
          {on.estudos && <Reveal i={3}><Card onPress={() => router.push('/estudos')}><Row style={{ gap: 14 }}>
            <Icon name="book" size={24} color={colors.accent} /><View style={{ flex: 1 }}><Txt size={18} weight="bold">Estudos</Txt><Muted size={14} num>{fmtInt(studyMin)} min nesta semana</Muted></View><Icon name="chevron-forward" size={18} color={colors.textDim} />
          </Row></Card></Reveal>}
        </View>
        <Gap />
        <LinkRow title="Tarefas e hábitos" note={routines.length ? `${routines[0].title}${routines.length > 1 ? ` e mais ${routines.length - 1}` : ''}` : 'Tudo em dia'} icon="checkbox-outline" to="/planejamento" />
        {on.agenda && <LinkRow title="Agenda" icon="calendar-outline" to="/agenda" />}
        <LinkRow title="Avisos" icon="notifications-outline" to="/avisos" />
      </>} />
    </Screen>
  );
}
