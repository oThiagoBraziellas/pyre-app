import React from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { nowBlock } from '@/engines';
import { consumedOn, templateForDay } from '@/state/plan';
import { putWithUndo, useList, useStore } from '@/state/store';
import { dur, fmt1, fmtInt, greeting, hm, longDate, weekOf, weekdayOf } from '@/state/time';
import { Columns } from '@/ui/layout/Columns';
import { HubBar, LinkRow } from '@/ui/layout/Hub';
import { Reveal } from '@/ui/motion';
import { Timeline } from '@/ui/Timeline';
import { exerciseByName } from '@/state/catalog';
import type { ArtKey } from '@/ui/figure';
import { PyreEmpty } from '@/ui/mascot';
import { Barra, type RingItem } from '@/ui/Ring';
import { WeekStrip } from '@/ui/WeekStrip';
import { Button, Card, Gap, ListItem, Muted, Row, Screen, Section, Txt } from '@/ui/components';
import { openBlock, setBlockStatus, useDayPlan, useNow, useSleepState } from '@/ui/hooks';
import { Palco } from '@/ui/Palco';
import { ComoEstou, Sugestao } from '@/ui/Cerebro';
import { useBrain } from '@/state/brain';
import { useTraining } from '@/ui/training';
import { colors, radius } from '@/ui/theme';

const ART: Partial<Record<string, ArtKey>> = { refeicao: 'comer', treino: 'agachamento', estudo: 'ler', revisao: 'ler', leitura: 'ler', sono: 'dormir', evento: 'trabalhar' };

export default function Hoje() {
  const now = useNow();
  const profile = useStore((s) => s.data.profile.me);
  const settings = useStore((s) => s.data.settings.main);
  const checkin = useStore((s) => s.data.checkins[now.date]);
  const plan = useDayPlan(now.date);
  const sleep = useSleepState();
  const { proposal } = useBrain(now.date, now.min);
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
  const nb = nowBlock(proposal?.key === 'mal' ? blocks.filter((b) => b.kind !== 'treino') : blocks, now.min, 1440);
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
    on.treino && { icon: 'barbell', label: 'Treinos', to: '/treino', value: `${training.perWeek[0]}`, note: `de ${training.goal}/semana`, part: training.perWeek[0] / training.goal },
    on.dieta && { icon: 'restaurant', label: 'Calorias', to: '/dieta', value: fmtInt(eaten.kcal), note: `de ${fmtInt(g.kcal)}`, part: eaten.kcal / g.kcal },
    on.dieta && { icon: 'water', label: 'Água', to: '/dieta', value: `${fmt1(ml / 1000)} L`, note: `de ${fmt1(g.waterMl / 1000)} L`, part: ml / g.waterMl },
    on.sono && { icon: 'moon', label: 'Sono', to: '/sono', value: slept ? dur(slept) : '–', note: `de ${dur(settings.sleepGoalMin)}`, part: slept / settings.sleepGoalMin },
    on.estudos && { icon: 'book', label: 'Estudos', to: '/estudos', value: `${studied} min`, note: studyPlan ? `de ${studyPlan} min` : 'hoje', part: studyPlan ? studied / studyPlan : 0 },
  ] as (RingItem | false)[]).filter((x) => !!x).slice(0, 4);

  return (
    <Screen>
      <HubBar title={`${greeting(now.min)}, ${profile.name.split(' ')[0]}`} note={longDate(now.date)} />
      <WeekStrip days={week} today={now.date} planned={(d) => on.treino && profile.trainingDays.includes(weekdayOf(d))} done={(d) => training.days.has(d)} />
      <Gap h={18} />
      <Barra items={rings} />
      <Gap h={20} />
      <Columns main={<>
        {proposal ? <Sugestao proposal={proposal} date={now.date} /> : null}
        <ComoEstou date={now.date} first={!checkin?.energy && now.min < 14 * 60} />

        <Reveal>
          {cur ? <Palco move={first?.key ?? ART[cur.kind] ?? 'agenda'} title={curTitle} titleSize={36} art={164}
            note={[cur.subtitle === `${cur.durationMin} min` ? null : cur.subtitle, `${cur.durationMin} min`, cur.fixed && 'horário fixo'].filter(Boolean).join(' · ')}
            bottom={<>
              {isNow && <View accessibilityRole="progressbar" aria-valuenow={Math.round((now.min - cur.start) / cur.durationMin * 100)} style={{ height: 8, borderRadius: 4, marginTop: 12, backgroundColor: 'rgba(0,0,0,0.3)' }}><View style={{ height: 8, borderRadius: 4, width: `${Math.min(100, (now.min - cur.start) / cur.durationMin * 100)}%`, backgroundColor: colors.onPrimary }} /></View>}
              <Row style={{ gap: 10, marginTop: 14 }}>
                <Button title={cur.status === 'em_andamento' ? 'Continuar' : 'Iniciar'} icon="play" variant="light" flex onPress={() => { setBlockStatus(now.date, cur.id, 'em_andamento', `${cur.title} iniciado.`); openBlock(cur); }} />
                <Button title="Já fiz" variant="dark" onPress={() => setBlockStatus(now.date, cur.id, 'feito', `${cur.title} concluído.`)} />
              </Row></>}>
            <Row style={{ gap: 8, minHeight: 40 }}>
              <View style={{ backgroundColor: colors.bg, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 5 }}>
                <Txt size={13} weight="bold" num>{isNow ? 'Agora' : (nb.startsInMin ?? 60) < 60 ? `Em ${nb.startsInMin} min` : `Às ${hm(cur.start)}`}</Txt>
              </View>
              <Txt size={14} weight="medium" num color={colors.onPrimary}>{hm(cur.start)} – {hm(cur.start + cur.durationMin)}</Txt>
            </Row>
          </Palco> : <Palco move="folga" title="Nada mais por hoje" note={late ? 'Alguns blocos passaram do horário. Dá para remarcar abaixo.' : 'O resto do dia está livre.'} art={164} />}
        </Reveal>
        <Section title="Seu dia" right={blocks.some((b) => b.status === 'pendente' && !b.fixed)
          ? <Button title="Remarcar" variant={late ? 'outline' : 'ghost'} small onPress={() => router.push('/replan')} /> : null} />
        <Gap h={8} />
        {blocks.length === 0 ? <PyreEmpty move="agenda">Nada planejado para hoje.</PyreEmpty>
          : <Timeline blocks={blocks} nowMin={now.min} currentId={cur?.id} isNow={isNow} onOpen={openBlock} />}
      </>} detail={<>
        <Section title="Mais" />
        {on.sono && <LinkRow title="Sono" note={slept ? `${dur(slept)} na última noite` : 'Anotar a última noite'} icon="moon-outline" to="/sono" />}
        {on.estudos && <LinkRow title="Estudos" note={`${fmtInt(studyMin)} min nesta semana`} icon="book-outline" to="/estudos" />}
        <LinkRow title="Como o Pyre te lê" note="O que ele sabe, de onde veio e o que não sabe" icon="pulse-outline" to="/cerebro" />
        <LinkRow title="Tarefas e hábitos" note={routines.length ? `${routines[0].title}${routines.length > 1 ? ` e mais ${routines.length - 1}` : ''}` : 'Tudo em dia'} icon="checkbox-outline" to="/planejamento" />
        {on.agenda && <LinkRow title="Agenda" icon="calendar-outline" to="/agenda" />}
        <LinkRow title="Avisos" icon="notifications-outline" to="/avisos" />
      </>} />
    </Screen>
  );
}
