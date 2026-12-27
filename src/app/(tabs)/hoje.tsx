import { ContextDay } from '@/ui/ContextDay';
import { fraction } from '@/engines/flow';
import { DayWindow } from '@/ui/DayWindow';
import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { nowBlock } from '@/engines';
import { consumedOn, previewDayPlan, templateForDay } from '@/state/plan';
import { useList, useStore } from '@/state/store';
import { addDays, dur, fmt1, fmtInt, hm, longDate, weekOf, weekdayOf } from '@/state/time';
import { Columns } from '@/ui/layout/Columns';
import { HubBar, LinkRow } from '@/ui/layout/Hub';
import { Timeline } from '@/ui/Timeline';
import { exerciseByName } from '@/state/catalog';
import { BLOCK_ART, MyCards } from '@/ui/MyCards';
import { Barra, type RingItem } from '@/ui/Ring';
import { WeekStrip } from '@/ui/WeekStrip';
import { Button, Gap, Row, Screen, Section, Txt } from '@/ui/components';
import { openBlock, setBlockStatus, useDayPlan, useNow, useSleepState } from '@/ui/hooks';
import { Palco } from '@/ui/Palco';
import { ComoEstou, Sugestao } from '@/ui/Cerebro';
import { useBrain } from '@/state/brain';
import { useTraining } from '@/ui/training';
import { colors } from '@/ui/theme';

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
  const routines = useList('routines').filter((r) => !r.paused && (r.kind === 'task' ? !r.done.length && (r.due ?? '') <= now.date : !r.done.includes(now.date)))
    .sort((a, b) => (a.due ?? '9').localeCompare(b.due ?? '9'));
  if (!profile || !settings) {
    return <Screen><Gap h={40} /><Txt>Perfil não encontrado.</Txt><Gap /><Button title="Configurar" onPress={() => router.replace('/onboarding')} /></Screen>;
  }

  const on = settings.modules;
  const week = weekOf(now.date);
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
    on.treino && { icon: 'barbell', label: 'Treinos', to: '/treino', value: `${training.perWeek[0]}`, note: `de ${training.goal} na semana`, part: fraction(training.perWeek[0],training.goal) },
    on.dieta && { icon: 'restaurant', label: 'Calorias', to: '/dieta', value: fmtInt(eaten.kcal), note: g.kcal ? `de ${fmtInt(g.kcal)}` : 'Sem meta', part: fraction(eaten.kcal,g.kcal) },
    on.dieta && { icon: 'water', label: 'Água', to: '/dieta', value: `${fmt1(ml / 1000)} L`, note: g.waterMl ? `de ${fmt1(g.waterMl / 1000)} L` : 'Sem meta', part: fraction(ml,g.waterMl) },
    on.sono && { icon: 'moon', label: 'Sono', to: '/sono', value: slept ? dur(slept) : '–', note: `de ${dur(settings.sleepGoalMin)}`, part: fraction(slept,settings.sleepGoalMin) },
    on.estudos && { icon: 'book', label: 'Estudos', to: '/estudos', value: `${studied} min`, note: studyPlan ? `de ${studyPlan} min` : 'hoje', part: studyPlan ? studied / studyPlan : 0 },
  ] as (RingItem | false)[]).filter((x) => !!x);

  const START: Partial<Record<string, string>> = { treino: 'Começar treino', estudo: 'Começar estudo', revisao: 'Revisar cartões', refeicao: 'Registrar refeição', evento: 'Abrir agenda' };
  const start = () => { if (!cur) return; if (cur.kind !== 'evento' && cur.kind !== 'refeicao' && cur.status !== 'em_andamento') setBlockStatus(now.date, cur.id, 'em_andamento', `${curTitle} em andamento.`); openBlock(cur); };
  const urgent = proposal?.priority === 1;
  const next = !cur ? previewDayPlan(addDays(now.date, 1))?.blocks ?? [] : [];
  const elapsed = cur ? Math.min(100, Math.round((now.min - cur.start) / cur.durationMin * 100)) : 0;

  return (
    <Screen>
      <HubBar title="Hoje" note={longDate(now.date)} />
      <Columns main={<>
        {urgent ? <Sugestao proposal={proposal} date={now.date} /> : null}
        {cur ? <Palco move={first?.key ?? BLOCK_ART[cur.kind] ?? 'agenda'} title={curTitle} titleSize={34} art={132}
          note={[isNow ? `Agora, até ${hm(cur.start + cur.durationMin)}` : hm(cur.start), `${cur.durationMin} min`, cur.fixed && 'horário fixo'].filter(Boolean).join(' · ')}
          bottom={<>
            {isNow ? <View accessibilityRole="progressbar" accessibilityLabel="Tempo do bloco" aria-valuenow={elapsed} style={{ height: 6, borderRadius: 3, marginTop: 12, backgroundColor: 'rgba(0,0,0,0.3)' }}><View style={{ height: 6, borderRadius: 3, width: `${elapsed}%`, backgroundColor: colors.onPrimary }} /></View> : null}
            <Row style={{ gap: 10, marginTop: 14 }}>
              <Button title={cur.status === 'em_andamento' ? 'Continuar' : START[cur.kind] ?? 'Começar'} variant="light" flex onPress={start} />
              {cur.kind === 'evento' ? null : <Button title="Já fiz" variant="dark" onPress={() => setBlockStatus(now.date, cur.id, 'feito', `${curTitle}: concluído.`)} />}
            </Row></>} />
          : <Palco move="folga" title={blocks.length ? 'Nada mais por hoje' : 'Dia livre'} note={late ? 'Alguns horários passaram. Remarque abaixo.' : blocks.length ? undefined : 'Nenhum horário marcado.'} art={120}
            bottom={blocks.length ? undefined : <Button title={on.agenda ? 'Marcar um compromisso' : 'Adicionar uma tarefa'} variant="light" style={{ marginTop: 12 }} onPress={() => router.push(on.agenda ? '/agenda' : '/planejamento')} />} />}
        <Gap h={14} />
        <ContextDay />
        {!urgent && proposal && !['tempo', 'cansaco'].includes(proposal.key) ? <Sugestao proposal={proposal} date={now.date} /> : null}
        {blocks.length ? <><Section title="Seu dia" right={blocks.some((b) => b.status === 'pendente' && !b.fixed)
          ? <Button title="Remarcar" variant={late ? 'outline' : 'ghost'} small onPress={() => router.push('/replan')} /> : null} />
          <Gap h={8} /><Timeline blocks={blocks} nowMin={now.min} currentId={cur?.id} isNow={isNow} onOpen={openBlock} /></> : null}
        {next.length ? <><Section title="Amanhã" /><Gap h={8} /><Timeline blocks={next} nowMin={-1} isNow={false} onOpen={() => router.push(on.agenda ? '/agenda' : '/planejamento')} /></> : null}
        <ComoEstou date={now.date} first={!checkin?.energy && now.min < 14 * 60} />
        <LinkRow title="Tarefas e hábitos" note={routines.length ? `${routines[0].title}${routines.length > 1 ? ` e mais ${routines.length - 1}` : ''}` : 'Nada pendente'} icon="checkbox-outline" to="/planejamento" />
        {on.agenda && proposal?.key !== 'tempo' && <View style={{ marginTop: 16 }}><DayWindow blocks={blocks} settings={settings} now={now.min} date={now.date} /></View>}
      </>} detail={<>
        {rings.length > 0 && <><Section title="Suas metas" /><Barra items={rings} /></>}
        {on.treino ? <><Section title="Semana" /><WeekStrip days={week} today={now.date} planned={(d) => profile.trainingDays.includes(weekdayOf(d))} done={(d) => training.days.has(d)} /></> : null}
        <MyCards />
      </>} />
    </Screen>
  );
}
