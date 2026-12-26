import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { adjustLoad, paceLabel, WEEKLY_SETS } from '@/engines';
import { templateForDay } from '@/state/plan';
import { putWithUndo, useList, useStore } from '@/state/store';
import { fmt1, fmtInt, longDate, mmss, weekOf, weekdayOf } from '@/state/time';
import { fitTitle, Bar, Button, Card, Gap, Icon, ListItem, Muted, Row, Screen, Section, Sheet, TopBar, Txt } from '@/ui/components';
import { useDayPlan, useNow, useSleepState } from '@/ui/hooks';
import { Columns } from '@/ui/layout/Columns';
import { HubActions } from '@/ui/layout/Hub';
import { MonthGrid } from '@/ui/MonthGrid';
import { useTraining } from '@/ui/training';
import { useRun } from '@/run/tracker';
import { amount } from '@/state/catalog';
import { MuscleMap } from '@/ui/MuscleMap';
import { ExerciseFigure, ExerciseThumb, Figure, FigureHero } from '@/ui/figure';
import { PyreEmpty, PyreHero } from '@/ui/mascot';
import { HotCard, StreakCard } from '@/ui/Fire';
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
  const sleep = useSleepState();
  const { done, runs, days, goal, perWeek, streak, muscles, fresh } = useTraining(now.date);
  const [day, setDay] = useState(now.date);
  const [showAdjust, setShowAdjust] = useState(false);
  const week = weekOf(now.date);
  const minutes = done.filter((s) => week.includes(s.date)).reduce((n, s) => n + (s.metrics?.durationSec ?? 0) / 60, 0)
    + runs.filter((r) => week.includes(r.date)).reduce((n, r) => n + r.metrics.activeSec / 60, 0);
  const shownMin = useCount(minutes);
  if (!profile) return null;

  const open = sessions.filter((s) => !s.endedAt).sort((a, b) => b.startedAt - a.startedAt);
  const tired = Object.entries(fresh).filter(([, v]) => v < 1).sort((a, b) => a[1] - b[1]);
  const { template, isTrainingDay } = templateForDay(day, profile);
  const r = sleep?.readiness;
  const preview = template && r ? adjustLoad(template, r) : null;
  const adjusted = plan?.loadAdjusted && day === now.date;
  const shown = adjusted && preview ? preview.template : template;
  const doneToday = done.some((x) => x.date === day && x.templateId === template?.id);
  const history = [
    ...done.filter((s) => s.metrics).map((s) => ({ id: s.id, at: s.startedAt, icon: 'barbell-outline' as const, title: s.title ?? templates.find((t) => t.id === s.templateId)?.title ?? 'Treino',
      note: `${brDate(s.date)} · ${mmss(s.metrics!.durationSec)} · ${fmtInt(s.metrics!.volumeKg)} kg`, to: `/treino/resumo/${s.id}` })),
    ...runs.map((x) => ({ id: x.id, at: x.startedAt, icon: 'navigate-outline' as const, title: `Corrida de ${fmt1(x.metrics.distanceM / 1000)} km`,
      note: `${brDate(x.date)} · ${mmss(x.metrics.activeSec)} · ${paceLabel(x.metrics.paceSec)} /km`, to: `/corrida/${x.id}` })),
  ].sort((a, b) => b.at - a.at);

  return (
    <Screen>
      <TopBar title="Treino" right={<HubActions />} />
      <Columns main={<>
        {open.map((s) => (
          <Card key={s.id} style={{ marginBottom: 12 }} onPress={() => router.push(`/treino/sessao/${s.templateId}`)}>
            <Muted num>{s.sets.filter((x) => x.done).length} de {s.sets.length} séries feitas</Muted>
            <Txt size={22} weight="semibold">Retomar {templates.find((t) => t.id === s.templateId)?.title ?? 'treino'}</Txt>
          </Card>
        ))}
        {shown && isTrainingDay && !open.some((s) => s.templateId === shown.id) ? (
          <Reveal><HotCard>
            <Row style={{ gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Muted size={14}>{day === now.date ? 'Hoje' : longDate(day)}</Muted>
                <Txt size={fitTitle(shown.title, 38)} weight="bold" style={{ marginTop: 4 }}>{shown.title}</Txt>
                <Muted num style={{ marginTop: 6 }}>{shown.exercises.reduce((n, e) => n + e.sets.length, 0)} séries · ~{shown.estMin} min</Muted>
              </View>
              <ExerciseFigure name={shown.exercises[0]?.name} size={176} style={{ marginRight: -12 }} />
            </Row>
            <View style={{ marginVertical: 18, gap: 8 }}>
              {shown.exercises.slice(0, 3).map((e, n) => (
                <Reveal key={e.id} i={n + 1} from="direita"><Row style={{ gap: 14, borderWidth: 1.5, borderColor: colors.borderStrong, borderRadius: radius.lg, padding: 8, backgroundColor: colors.surface }}>
                  <ExerciseThumb name={e.name} />
                  <View style={{ flex: 1 }}><Txt size={16} weight="semibold" numberOfLines={1}>{e.name}</Txt><Muted size={14} num>{e.sets.length} × {amount(e.name, e.sets[0]?.reps ?? 0, true)}{e.sets[0]?.weightKg ? ` · ${fmt1(e.sets[0].weightKg)} kg` : ''}</Muted></View>
                </Row></Reveal>
              ))}
              {shown.exercises.length > 3 ? <Muted size={14} center>e mais {shown.exercises.length - 3}</Muted> : null}
            </View>
            {doneToday ? <Row style={{ gap: 8, justifyContent: 'center', minHeight: 44 }}><Icon name="checkmark-circle" size={24} color={colors.accent} /><Txt size={18} weight="bold">Treino feito</Txt></Row>
              : <Button title="Iniciar treino" icon="play" onPress={() => router.push(`/treino/sessao/${shown.id}`)} disabled={day !== now.date} />}
          </HotCard></Reveal>
        ) : !isTrainingDay ? (
          <Reveal><HotCard><Row style={{ gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Muted size={14}>{day === now.date ? 'Hoje' : longDate(day)}</Muted>
              <Txt size={28} weight="bold" style={{ marginTop: 4 }}>Descanso</Txt>
              <Muted style={{ marginTop: 6 }}>Faz parte do plano. A chama não apaga.</Muted>
            </View>
            <PyreHero mood="pensando" size={170} color={colors.ember} />
          </Row></HotCard></Reveal>
        ) : null}
        {r && r.level !== 'normal' && day === now.date && isTrainingDay && !doneToday && preview?.changes.length ? (
          <ListItem title={adjusted ? 'Versão mais leve aplicada' : r.message} subtitle={adjusted ? `${r.volumeCutPct}% menos volume` : 'Ver a versão mais leve'}
            onPress={adjusted ? undefined : () => setShowAdjust(true)} />
        ) : null}
        <Gap h={12} />
        <Reveal i={2}><Card onPress={() => router.push('/corrida')} style={{ overflow: 'hidden', paddingVertical: 14 }}>
          <Row style={{ gap: 10 }}>
            <View style={{ flex: 1 }}><Txt size={26} weight="bold" color={colors.run}>{running ? 'Voltar para a corrida' : 'Correr'}</Txt><Muted size={14}>Distância, ritmo e trajeto por GPS</Muted></View>
            <FigureHero move="corrida" size={120} color={colors.run} />
          </Row>
        </Card></Reveal>

        <Gap h={12} />
        <Row style={{ gap: 12, alignItems: 'stretch' }}>
          {([['Programas', 'terra', '/treino/programas'], ['Intervalado', 'corda', '/treino/intervalo'], ['Exercícios', 'rosca-direta', '/treino/biblioteca']] as const).map(([title, move, to]) => (
            <Card key={title} style={{ flex: 1, padding: 10, alignItems: 'center' }} onPress={() => router.push(to)}><Figure move={move} live={false} size={84} /><Txt size={14} weight="semibold" center>{title}</Txt></Card>
          ))}
        </Row>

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
        <Reveal i={1}><Row style={{ gap: 12, alignItems: 'stretch' }}>
          <Card style={{ flex: 1, justifyContent: 'space-between' }}>
            <Row style={{ gap: 10 }}><Txt size={34} weight="bold" num>{perWeek[0]}</Txt><Muted size={13} style={{ flex: 1 }}>de {goal} dias{'\n'}na semana</Muted></Row>
            <View style={{ height: 1, backgroundColor: colors.borderStrong, marginVertical: 8 }} />
            <Row style={{ gap: 10 }}><Txt size={34} weight="bold" num>{fmtInt(shownMin)}</Txt><Muted size={13} style={{ flex: 1 }}>minutos{'\n'}na semana</Muted></Row>
          </Card>
          <StreakCard weeks={streak.weeks} style={{ flex: 1 }} onPress={() => router.push('/evolucao')} />
        </Row></Reveal>
        <Gap h={12} />
        <Reveal i={2}><Card><MonthGrid today={now.date} selected={day} onSelect={setDay} planned={(d) => profile.trainingDays.includes(weekdayOf(d))} goal={goal}
          kind={(d) => done.some((x) => x.date === d) ? 'forca' : days.has(d) ? 'corrida' : null} /></Card></Reveal>
        <Section title="Fichas" right={<Button title="Nova" icon="add" variant="ghost" small onPress={() => router.push('/treino/ficha/novo')} />} />
        {templates.map((t) => (
          <ListItem key={t.id} left={<Txt weight="semibold" center color={colors.textMuted} style={{ width: 20 }}>{t.letter}</Txt>}
            title={t.title} subtitle={`${t.exercises.length} exercícios · ~${t.estMin} min`} onPress={() => router.push(`/treino/ficha/${t.id}`)} />
        ))}
        <Section title="Histórico" />
        {!history.length && <PyreEmpty mood="curioso">Conclua o primeiro treino e ele aparece aqui.</PyreEmpty>}
        {history.slice(0, 8).map((h) => <ListItem key={h.id} left={<Icon name={h.icon} color={colors.textMuted} />} title={h.title} subtitle={h.note} onPress={() => router.push(h.to as never)} />)}
      </>} />

      <Sheet visible={showAdjust} onClose={() => setShowAdjust(false)}>
        <Txt size={22} weight="semibold">Versão mais leve</Txt>
        <Muted style={{ marginTop: 4 }} num>{r?.message}</Muted>
        <Gap h={14} />
        {preview?.changes.map((c, i) => (
          <Row key={i} style={{ paddingVertical: 12, gap: 6, borderBottomWidth: 1, borderColor: colors.border }}>
            <Txt style={{ flex: 1 }} weight="medium" numberOfLines={1}>{c.name}</Txt>
            <Muted num>{c.before} → </Muted><Txt num weight="semibold">{c.after} {c.field === 'sets' ? 'séries' : 'kg'}</Txt>
          </Row>
        ))}
        <Row style={{ gap: 12, marginTop: 16 }}>
          <Button title="Manter o plano" variant="outline" flex onPress={() => setShowAdjust(false)} />
          <Button title="Usar esta" flex onPress={() => {
            if (plan) putWithUndo('blocks', { ...plan, loadAdjusted: true }, 'Versão mais leve aplicada hoje.');
            setShowAdjust(false);
          }} />
        </Row>
      </Sheet>
    </Screen>
  );
}
