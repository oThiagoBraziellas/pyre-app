import { sheetOf } from '@/engines/routine';
import { ContextDay } from '@/ui/ContextDay';
import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { paceLabel, WEEKLY_SETS } from '@/engines';
import { templateForDay, trainBlock, versionOf } from '@/state/plan';
import { useBrain } from '@/state/brain';
import { Sugestao } from '@/ui/Cerebro';
import { putWithUndo, useList, useStore } from '@/state/store';
import { fmt1, fmtInt, longDate, mmss, weekOf, weekdayOf } from '@/state/time';
import { Bar, Button, Card, Gap, Icon, ListItem, Muted, Press, Row, Screen, Section, Sheet, TopBar, Txt } from '@/ui/components';
import { Note } from '@/ui/Marca';
import { Palco } from '@/ui/Palco';
import { useDayPlan, useNow } from '@/ui/hooks';
import { Columns } from '@/ui/layout/Columns';
import { HubBar } from '@/ui/layout/Hub';
import { MonthGrid } from '@/ui/MonthGrid';
import { streakLabel, useTraining } from '@/ui/training';
import { useRun } from '@/run/tracker';
import { amount, exerciseByName, EXERCISES } from '@/state/catalog';
import { MuscleMap } from '@/ui/MuscleMap';
import { ExerciseThumb, ThumbStack } from '@/ui/figure';
import { PyreEmpty } from '@/ui/mascot';
import { Barra } from '@/ui/Ring';
import { Reveal, useCount } from '@/ui/motion';
import { colors, radius } from '@/ui/theme';

const brDate = (d: string) => d.split('-').reverse().join('/');

export default function Treino() {
  const now = useNow();
  const profile = useStore((s) => s.data.profile.me);
  const templates = useList('templates').sort((a, b) => a.letter.localeCompare(b.letter));
  const sessions = useList('sessions');
  const running = useRun((s) => !!s.active);
  const plan = useDayPlan(now.date);
  const { proposal } = useBrain(now.date, now.min);
  const { done, runs, days, goal, perWeek, streak, muscles, fresh } = useTraining(now.date);
  const [day, setDay] = useState(now.date);
  const week = weekOf(now.date);
  const minutes = done.filter((s) => week.includes(s.date)).reduce((n, s) => n + (s.metrics?.durationSec ?? 0) / 60, 0)
    + runs.filter((r) => week.includes(r.date)).reduce((n, r) => n + r.metrics.activeSec / 60, 0);
  const shownMin = useCount(minutes);
  const weekSets = done.filter((s) => week.includes(s.date)).flatMap((s) => s.sets).filter((s) => s.done);
  const sets = weekSets.length;
  const volume = useCount(weekSets.reduce((n, s) => n + s.weightKg * s.reps, 0));
  if (!profile) return null;

  // Referência da semana: média das fichas vezes os dias de treino.
  const mean = (f: (t: (typeof templates)[number]) => number) => templates.length ? Math.round(templates.reduce((n, t) => n + f(t), 0) / templates.length * goal) : 0;
  const target = { sets: mean((t) => t.exercises.reduce((n, e) => n + e.sets.length, 0)), min: mean((t) => t.estMin),
    kg: mean((t) => t.exercises.reduce((n, e) => n + e.sets.reduce((k, s) => k + (s.weightKg ?? 0) * s.reps, 0), 0)) };
  const open = sessions.filter((s) => !s.endedAt).sort((a, b) => b.startedAt - a.startedAt);
  const tired = Object.entries(fresh).filter(([, v]) => v < 1).sort((a, b) => a[1] - b[1]);
  const usual = templateForDay(day, profile);
  // Hoje vale o que está no plano: treino movido, trocado ou descanso combinado.
  const blocks = (day === now.date ? plan?.blocks : undefined)?.filter((b) => b.kind === 'treino');
  const pending = blocks?.find((b) => b.status !== 'pulado');
  const template = templates.find((t) => !!pending && sheetOf(pending.id) === t.id) ?? usual.template;
  const isTrainingDay = blocks?.length ? !!pending : usual.isTrainingDay;
  const variant = day === now.date ? plan?.variant : undefined;
  const shown = template && versionOf(template, variant);
  const doneToday = done.some((x) => x.date === day && x.templateId === template?.id);
  const history = [
    ...done.filter((s) => s.metrics).map((s) => ({ id: s.id, at: s.startedAt, icon: 'barbell-outline' as const, title: s.title ?? templates.find((t) => t.id === s.templateId)?.title ?? 'Treino',
      note: `${brDate(s.date)} · ${mmss(s.metrics!.durationSec)} · ${fmtInt(s.metrics!.volumeKg)} kg`, to: `/treino/resumo/${s.id}` })),
    ...runs.map((x) => ({ id: x.id, at: x.startedAt, icon: 'navigate-outline' as const, title: `Corrida de ${fmt1(x.metrics.distanceM / 1000)} km`,
      note: `${brDate(x.date)} · ${mmss(x.metrics.activeSec)} · ${paceLabel(x.metrics.paceSec)} /km`, to: `/corrida/${x.id}` })),
  ].sort((a, b) => b.at - a.at);

  return (
    <Screen>
      <HubBar title="Treino" note={streak.weeks ? streakLabel(streak) : `${goal} dias por semana no plano`} />
      <Barra items={[
        { icon: 'calendar', label: 'Treinos', value: `${perWeek[0]}`, note: `de ${goal}`, part: perWeek[0] / goal },
        { icon: 'layers', label: 'Séries', value: `${sets}`, note: target.sets ? `de ${target.sets}` : undefined, part: sets / target.sets },
        { icon: 'barbell', label: 'Carga', value: `${fmtInt(volume)} kg`, note: target.kg ? `de ${fmtInt(target.kg)}` : undefined, part: volume / target.kg },
        { icon: 'time', label: 'Tempo', value: `${fmtInt(shownMin)} min`, note: target.min ? `de ${target.min}` : undefined, part: minutes / target.min },
      ]} />
      {!done.length && !runs.length ? <Note style={{ marginTop: 14 }}>Conclua o primeiro treino para carregar as anilhas.</Note> : null}
      <Gap h={20} />
      <Columns main={<>
        {day===now.date && <ContextDay area="treino" />}
        {proposal && proposal.key!=='cansaco' && proposal.pillar === 'treino' ? <Sugestao proposal={proposal} date={now.date} /> : null}
        {open.map((s) => (
          <Card key={s.id} style={{ marginBottom: 12 }} onPress={() => router.push(`/treino/sessao/${s.templateId}`)}>
            <Muted num>{s.sets.filter((x) => x.done).length} de {s.sets.length} séries feitas</Muted>
            <Txt size={22} weight="semibold">Retomar {templates.find((t) => t.id === s.templateId)?.title ?? s.title ?? 'treino'}</Txt>
          </Card>
        ))}
        {!templates.length && !open.length ? <PyreEmpty move="terra" action="Escolher um programa" onAction={() => router.push('/treino/programas')}>Você ainda não tem fichas. Escolha um programa pronto ou monte a sua em Nova.</PyreEmpty> : null}
        {shown && isTrainingDay && !open.some((s) => s.templateId === shown.id) ? (
          <Reveal><Palco move={exerciseByName(shown.exercises[0]?.name ?? '')?.key ?? 'agachamento'} title={shown.title} titleSize={38} art={176}
            note={`${day === now.date ? 'Hoje' : longDate(day)} · ${shown.exercises.reduce((n, e) => n + e.sets.length, 0)} séries · ~${shown.estMin} min`}
            bottom={doneToday ? <Row style={{ gap: 8, minHeight: 44, marginTop: 10 }}><Icon name="checkmark-circle" size={24} color={colors.onPrimary} /><Txt size={17} weight="semibold" color={colors.onPrimary}>Treino feito</Txt></Row>
              : <Button title="Iniciar treino" icon="play" variant="light" style={{ marginTop: 12 }} onPress={() => router.push(`/treino/sessao/${shown.id}`)} disabled={day !== now.date || proposal?.key === 'mal'} />} />
            <View style={{ marginVertical: 18, gap: 8 }}>
              {shown.exercises.slice(0, 3).map((e, n) => (
                <Reveal key={e.id} i={n + 1} from="direita"><Row style={{ gap: 14, minHeight: 64 }}>
                  <ExerciseThumb name={e.name} size={52} />
                  <View style={{ flex: 1 }}><Txt size={16} weight="semibold" numberOfLines={1}>{e.name}</Txt><Muted size={14} num>{e.sets.length} × {amount(e.name, e.sets[0]?.reps ?? 0, true)}{e.sets[0]?.weightKg ? ` · ${fmt1(e.sets[0].weightKg)} kg` : ''}</Muted></View>
                </Row></Reveal>
              ))}
              {shown.exercises.length > 3 ? <Button title={`Ver os ${shown.exercises.length} exercícios`} variant="ghost" small onPress={() => router.push(`/treino/ficha/${shown.id}`)} /> : null}
            </View>
          </Reveal>
        ) : !isTrainingDay && templates.length ? (
          <Reveal><Palco move="folga" title="Descanso" titleSize={42} art={176} note={`${day === now.date ? 'Hoje' : longDate(day)}. Faz parte do plano e a sequência continua.`} /></Reveal>
        ) : null}
        {variant && !doneToday && isTrainingDay ? <ListItem title={variant.kind === 'curta' ? `Versão de ${shown?.estMin} min` : 'Versão mais leve'} subtitle="Toque para voltar à ficha completa"
          onPress={() => plan && putWithUndo('blocks', { ...plan, variant: undefined, blocks: plan.blocks.map((b) => b.id === pending?.id && template ? { ...b, ...trainBlock(template) } : b) }, 'Ficha completa de volta.')} /> : null}
        <Gap h={12} />
        <Section title="Minhas fichas" right={<Button title="Nova" icon="add" variant="ghost" small onPress={() => router.push('/treino/ficha/novo')} />} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 6 }}>{templates.map((t) => (
          <View key={t.id} style={{ flexGrow: 1, flexBasis: '45%' }}><Press accessibilityRole="button" accessibilityLabel={`Abrir ficha ${t.title}`} onPress={() => router.push(`/treino/ficha/${t.id}`)}><Card style={{ minHeight: 150, padding: 14, justifyContent: 'space-between' }}>
            <ThumbStack max={3} names={t.exercises.map((e) => e.name)} size={44} />
            <View style={{ marginTop: 10 }}><Txt size={23} weight="display" numberOfLines={2}>{t.title}</Txt><Muted size={13} num>{t.exercises.length} exercícios · ~{t.estMin} min</Muted></View>
          </Card></Press></View>
        ))}</View>
        <Gap h={12} />
        <ListItem left={<Icon name="flash" />} title="Treino de agora" subtitle="Em casa ou na academia, no tempo que você tem" onPress={() => router.push('/treino/montar')} />
        <ListItem left={<Icon name="navigate" />} title={running ? 'Voltar para a corrida' : 'Correr'} subtitle="Distância, ritmo e trajeto por GPS" onPress={() => router.push('/corrida')} />
        <ListItem left={<Icon name="timer-outline" />} title="Intervalado" subtitle="Tabata e tempos do seu jeito" onPress={() => router.push('/treino/intervalo')} />
        <ListItem left={<Icon name="trending-up" />} title="Passo a passo" subtitle="Flexão, barra e parada de mão do zero" onPress={() => router.push('/treino/passos')} />
        <ListItem left={<Icon name="heart-outline" />} title="Ritmos e batimentos" subtitle="Tempo provável de prova e zonas" onPress={() => router.push('/treino/ritmos')} />
        <ListItem left={<Icon name="albums-outline" />} title="Programas" subtitle="Fichas prontas para usar" onPress={() => router.push('/treino/programas')} />
        <ListItem left={<Icon name="search" />} title="Exercícios" subtitle={`${EXERCISES.length} com desenho e passo a passo`} onPress={() => router.push('/treino/biblioteca')} />

        <Section title="Recuperação" />
        <Card><MuscleMap heat={fresh} />
          <Muted size={14} center style={{ marginTop: 12 }}>{tired.length ? `Descansando: ${tired.map(([m, v]) => `${m.toLowerCase()} ${Math.round(v * 100)}%`).join(', ')}.` : 'Tudo descansado. Pode treinar qualquer músculo.'}</Muted></Card>

        <Section title="Séries por músculo na semana" right={<Muted size={13} num>referência: {WEEKLY_SETS}</Muted>} />
        {!Object.keys(muscles).length ? <Muted>As séries que você concluir aparecem aqui.</Muted>
          : Object.entries(muscles).sort((a, b) => b[1] - a[1]).map(([m, n]) => (
            <Row key={m} style={{ gap: 12, minHeight: 40 }}>
              <Txt style={{ width: 104 }}>{m}</Txt>
              <View style={{ flex: 1 }}><Bar value={n / WEEKLY_SETS} height={12} /></View>
              <Txt num weight="semibold" style={{ width: 34, textAlign: 'right' }}>{n.toLocaleString('pt-BR')}</Txt>
            </Row>
          ))}
      </>} detail={<>
        <Gap h={12} />
        <Reveal i={2}><Card><MonthGrid today={now.date} selected={day} onSelect={setDay} planned={(d) => profile.trainingDays.includes(weekdayOf(d))} goal={goal}
          kind={(d) => done.some((x) => x.date === d) ? 'forca' : days.has(d) ? 'corrida' : null} /></Card></Reveal>
        <Section title="Histórico" />
        {!history.length && <PyreEmpty move="terra">Conclua o primeiro treino e ele aparece aqui.</PyreEmpty>}
        {history.slice(0, 8).map((h) => <ListItem key={h.id} left={<Icon name={h.icon} color={colors.textMuted} />} title={h.title} subtitle={h.note} onPress={() => router.push(h.to as never)} />)}
      </>} />

    </Screen>
  );
}
