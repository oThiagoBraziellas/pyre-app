import { ContextDay } from '@/ui/ContextDay';
import { DayWindow } from '@/ui/DayWindow';
import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { nowBlock } from '@/engines';
import { sheetOf } from '@/engines/routine';
import { previewDayPlan, templateForDay } from '@/state/plan';
import { useList, useStore } from '@/state/store';
import { addDays, hm, longDate, weekOf, weekdayOf } from '@/state/time';
import { Columns } from '@/ui/layout/Columns';
import { HubBar, LinkRow } from '@/ui/layout/Hub';
import { Timeline } from '@/ui/Timeline';
import { exerciseByName } from '@/state/catalog';
import { MyCards } from '@/ui/MyCards';
import { DayLine } from '@/ui/DayLine';
import { WeekStrip } from '@/ui/WeekStrip';
import { Button, Gap, Row, Screen, Section, Txt } from '@/ui/components';
import { openBlock, setBlockStatus, useDayPlan, useNow } from '@/ui/hooks';
import { Palco } from '@/ui/Palco';
import { ComoEstou, Sugestao } from '@/ui/Cerebro';
import { useBrain } from '@/state/brain';
import { useTraining } from '@/ui/training';
import { colors } from '@/ui/theme';

export default function Hoje() {
  const now = useNow();
  const profile = useStore((s) => s.data.profile.me);
  const templates = useStore((s) => s.data.templates);
  const settings = useStore((s) => s.data.settings.main);
  const checkin = useStore((s) => s.data.checkins[now.date]);
  const plan = useDayPlan(now.date);
  const { proposal } = useBrain(now.date, now.min);
  const training = useTraining(now.date);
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
  const curTitle = (cur?.title ?? '').replace(/^Treino \w · /, '').replace(' — ', ' · ');
  const sheet = cur?.kind === 'treino' ? templates[sheetOf(cur.id)] ?? templateForDay(now.date, profile).template : undefined;
  const first = exerciseByName(sheet?.exercises[0]?.name ?? ''); const exercises = sheet?.exercises.length;
  const wait = cur ? cur.start - now.min : 0;
  const late = blocks.some((b) => b.status === 'pendente' && !b.fixed && b.start + b.durationMin <= now.min);

  const START: Partial<Record<string, string>> = { treino: 'Começar treino', estudo: 'Começar estudo', revisao: 'Revisar cartões', refeicao: 'Registrar refeição', evento: 'Abrir agenda' };
  const start = () => { if (!cur) return; if (cur.kind !== 'evento' && cur.kind !== 'refeicao' && cur.status !== 'em_andamento') setBlockStatus(now.date, cur.id, 'em_andamento', `${curTitle} em andamento.`); openBlock(cur); };
  const urgent = proposal?.priority === 1;
  const next = !cur ? previewDayPlan(addDays(now.date, 1))?.blocks ?? [] : [];

  return (
    <Screen>
      <HubBar title="Hoje" note={longDate(now.date)} />
      <DayLine blocks={blocks} nowMin={now.min} currentId={cur?.id} />
      <Gap h={18} />
      <Columns main={<>
        {urgent ? <Sugestao proposal={proposal} date={now.date} /> : null}
        {cur ? <Palco move={first?.key} title={curTitle} over={<Txt size={14} weight="semibold" num color={colors.accentSoft}>{isNow ? `Agora, até ${hm(cur.start + cur.durationMin)}` : wait > 0 ? wait < 60 ? `Em ${wait} ${wait === 1 ? 'minuto' : 'minutos'}` : `Às ${hm(cur.start)}` : `Era às ${hm(cur.start)}`}</Txt>}
          note={[`${hm(cur.start)} às ${hm(cur.start + cur.durationMin)}`, exercises && `${exercises} exercícios`, cur.fixed && 'horário fixo'].filter(Boolean).join(', ')}
          bottom={<Row style={{ gap: 10, marginTop: 14 }}>
            <Button title={cur.status === 'em_andamento' ? 'Continuar' : START[cur.kind] ?? 'Começar'} flex onPress={start} />
            {cur.kind === 'evento' ? null : <Button title="Já fiz" variant="ghost" onPress={() => setBlockStatus(now.date, cur.id, 'feito', `${curTitle}: concluído.`)} />}
          </Row>} />
          : <Palco title={blocks.length ? 'Nada mais por hoje' : 'Dia livre'} note={late ? 'Alguns horários passaram. Remarque abaixo.' : blocks.length ? undefined : 'Nenhum horário marcado.'}
            bottom={blocks.length ? undefined : <Button title={on.agenda ? 'Marcar um compromisso' : 'Adicionar uma tarefa'} style={{ marginTop: 14 }} onPress={() => router.push(on.agenda ? '/agenda' : '/planejamento')} />} />}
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
        {on.treino ? <><Section title="Semana" /><WeekStrip days={week} today={now.date} planned={(d) => profile.trainingDays.includes(weekdayOf(d))} done={(d) => training.days.has(d)} /></> : null}
        <MyCards />
      </>} />
    </Screen>
  );
}
