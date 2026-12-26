import React from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { nowBlock } from '@/engines';
import { consumedOn } from '@/state/plan';
import { useList, useStore } from '@/state/store';
import { fmtInt, greeting, hm, longDate, weekOf, weekdayOf } from '@/state/time';
import { DayScore } from '@/ui/components/DayScore';
import { Columns } from '@/ui/layout/Columns';
import { HubActions } from '@/ui/layout/Hub';
import { Reveal } from '@/ui/motion';
import { Energy } from '@/ui/Energy';
import { Timeline } from '@/ui/Timeline';
import { WeekStrip } from '@/ui/WeekStrip';
import { Bar, Button, Card, Gap, IconButton, ListItem, Muted, Row, Screen, Section, TopBar, Txt } from '@/ui/components';
import { openBlock, setBlockStatus, useDayPlan, useNow, useSleepState } from '@/ui/hooks';
import { colors } from '@/ui/theme';

export default function Hoje() {
  const now = useNow();
  const profile = useStore((s) => s.data.profile.me);
  const settings = useStore((s) => s.data.settings.main);
  const plan = useDayPlan(now.date);
  const sleep = useSleepState();
  const sessions = useList('sessions');
  const studies = useList('study_sessions');
  useStore((s) => s.data.meals);

  const night = useList('sleep').find(n => n.date === now.date);
  const routines = useList('routines').filter(r => !r.paused && (r.kind === 'task' ? !r.done.length : !r.done.includes(now.date)));
  if (!profile || !settings) {
    return <Screen><Gap h={40} /><Txt>Perfil não encontrado.</Txt><Gap /><Button title="Configurar" onPress={() => router.replace('/onboarding')} /></Screen>;
  }

  const week = weekOf(now.date);
  const doneWeek = sessions.filter((x) => x.endedAt && week.includes(x.date)).length;
  const studyMin = studies.filter((x) => week.includes(x.date)).reduce((a, x) => a + x.minutes, 0);
  const blocks = plan?.blocks ?? [];
  const nb = nowBlock(blocks, now.min, 1440);
  const cur = nb.block;
  const isNow = nb.state === 'agora';
  const eaten = consumedOn(now.date);
  const g = settings.goals;
  const trainBlock = blocks.find((b) => b.kind === 'treino');
  const pendingLeft = blocks.some((b) => b.status === 'pendente' && !b.fixed && b.start + b.durationMin <= now.min);

  return (
    <Screen>
      <TopBar title={longDate(now.date).replace(' de ', ' ')} note={`${greeting(now.min)}, ${profile.name.split(' ')[0]}`} right={<>
        <IconButton name="notifications-outline" label="Notificações" onPress={() => router.push('/avisos')} />
        <HubActions />
      </>} />
      <Columns main={<>
        {/* Bloco Agora: responde "o que eu faço agora?" */}
        <Reveal>
          <Card>
            {cur ? <>
              <Row style={{ gap: 8 }}>
                {isNow && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.signal }} />}
                <Txt size={14} weight="medium" num color={isNow ? colors.signal : colors.textMuted} style={{ flex: 1 }}>
                  {isNow ? 'Agora' : (nb.startsInMin ?? 60) < 60 ? `Em ${nb.startsInMin} min` : `Às ${hm(cur.start)}`}
                </Txt>
                <Muted size={14} num>{hm(cur.start)} – {hm(cur.start + cur.durationMin)}</Muted>
              </Row>
              <Txt size={28} weight="semibold" style={{ marginTop: 10 }}>{cur.title.replace(' — ', ' · ')}</Txt>
              <Muted num>{[cur.subtitle === `${cur.durationMin} min` ? null : cur.subtitle, `${cur.durationMin} min`, cur.fixed && 'horário fixo'].filter(Boolean).join(' · ')}</Muted>
              {isNow && <View style={{ marginTop: 18 }}><Bar value={(now.min - cur.start) / cur.durationMin} color={colors.signal} /></View>}
              <Row style={{ gap: 8, marginTop: 18 }}>
                <Button title={cur.status === 'em_andamento' ? 'Continuar' : 'Iniciar'} variant={isNow ? 'accent' : 'primary'} flex small onPress={() => { setBlockStatus(now.date, cur.id, 'em_andamento', `${cur.title} iniciado.`); openBlock(cur); }} />
                <Button title="Concluir" variant="outline" flex small onPress={() => setBlockStatus(now.date, cur.id, 'feito', `${cur.title} concluído.`)} />
              </Row>
            </> : <>
              <Txt size={20} weight="semibold">Sem próximo bloco</Txt>
              <Muted>{pendingLeft ? 'Há atividades atrasadas. Revise os horários abaixo.' : 'Seu dia está livre até o fim da agenda.'}</Muted>
            </>}
          </Card>
        </Reveal>
        {settings.modules.sono && sleep && sleep.readiness.level !== 'normal' ? (
          <ListItem title={sleep.readiness.message} subtitle="Ver ajuste do treino" onPress={() => router.push('/treino')} />
        ) : null}
        <Section title="Linha do tempo" right={blocks.some((b) => b.status === 'pendente' && !b.fixed)
          ? <Button title="Replanejar" variant={pendingLeft ? 'outline' : 'ghost'} small onPress={() => router.push('/replan')} /> : null} />
        <Gap h={8} />
        {blocks.length === 0 ? <Muted>Sem blocos hoje.</Muted>
          : <Timeline blocks={blocks} nowMin={now.min} currentId={cur?.id} isNow={isNow} onOpen={openBlock} />}
      </>} detail={<>
        <DayScore blocks={blocks} sleep={settings.modules.sono ? night?.minutes : undefined} goal={settings.sleepGoalMin} />
        {settings.modules.treino && (
          <Pressable accessibilityRole="button" onPress={() => router.push('/treino')}>
            <Section title="Treino" right={<Muted size={14} num>{doneWeek} de {profile.trainingDays.length} na semana</Muted>} />
            <Txt weight="medium">{trainBlock?.title.replace(' — ', ' · ') ?? 'Descanso'}</Txt>
            <Muted size={13} num>{trainBlock ? (trainBlock.status === 'feito' ? 'Concluído' : `Hoje às ${hm(trainBlock.start)}`) : 'Sem treino hoje'}</Muted>
            <Gap h={8} />
            <WeekStrip days={week} today={now.date} planned={(d) => profile.trainingDays.includes(weekdayOf(d))} done={(d) => sessions.some((x) => x.date === d && x.endedAt)} />
          </Pressable>
        )}
        {settings.modules.dieta && (
          <Pressable accessibilityRole="button" onPress={() => router.push('/dieta')}>
            <Section title="Alimentação" />
            <Energy kcal={eaten.kcal} goal={g.kcal} />
            <Row style={{ gap: 16, marginTop: 14 }}>
              {([['Proteína', eaten.proteinG, g.proteinG], ['Carboidrato', eaten.carbsG, g.carbsG], ['Gordura', eaten.fatG, g.fatG]] as const).map(([label, v, goal]) => (
                <View key={label} style={{ flex: 1 }}><Muted size={12}>{label}</Muted><Txt size={14} num>{Math.round(v)}<Muted size={13}> / {goal} g</Muted></Txt></View>
              ))}
            </Row>
          </Pressable>
        )}
        <Gap h={20} />
        {settings.modules.estudos && <ListItem title="Estudos na semana" right={<Txt weight="semibold" num>{fmtInt(studyMin)} min</Txt>} onPress={() => router.push('/estudos')} />}
        {routines.length > 0 && <ListItem title={routines[0].title} subtitle={routines.length > 1 ? `Mais ${routines.length - 1} em Planejamento` : 'Pendente em Planejamento'} onPress={() => router.push('/planejamento')} />}
      </>} />
    </Screen>
  );
}
