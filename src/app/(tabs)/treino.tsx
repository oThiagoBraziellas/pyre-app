import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { adjustLoad, paceLabel, WEEKLY_SETS } from '@/engines';
import { templateForDay } from '@/state/plan';
import { putWithUndo, useList, useStore } from '@/state/store';
import { fmt1, fmtInt, longDate, mmss, weekOf, weekdayOf } from '@/state/time';
import { Bar, Button, Card, Gap, Icon, ListItem, Muted, Row, Screen, Section, Sheet, TopBar, Txt } from '@/ui/components';
import { useDayPlan, useNow, useSleepState } from '@/ui/hooks';
import { Columns } from '@/ui/layout/Columns';
import { HubActions } from '@/ui/layout/Hub';
import { MonthGrid } from '@/ui/MonthGrid';
import { streakLabel, useTraining } from '@/ui/training';
import { useRun } from '@/run/tracker';
import { colors } from '@/ui/theme';

const brDate = (d: string) => d.split('-').reverse().join('/');

export default function Treino() {
  const now = useNow();
  const profile = useStore((s) => s.data.profile.me);
  const templates = useList('templates').sort((a, b) => a.letter.localeCompare(b.letter));
  const sessions = useList('sessions');
  const running = useRun((s) => !!s.active);
  const plan = useDayPlan(now.date);
  const sleep = useSleepState();
  const { done, runs, days, goal, perWeek, streak, muscles } = useTraining(now.date);
  const [day, setDay] = useState(now.date);
  const [showAdjust, setShowAdjust] = useState(false);
  if (!profile) return null;

  const week = weekOf(now.date);
  const minutes = done.filter((s) => week.includes(s.date)).reduce((n, s) => n + (s.metrics?.durationSec ?? 0) / 60, 0)
    + runs.filter((r) => week.includes(r.date)).reduce((n, r) => n + r.metrics.activeSec / 60, 0);
  const open = sessions.filter((s) => !s.endedAt).sort((a, b) => b.startedAt - a.startedAt);
  const { template, isTrainingDay } = templateForDay(day, profile);
  const r = sleep?.readiness;
  const preview = template && r ? adjustLoad(template, r) : null;
  const adjusted = plan?.loadAdjusted && day === now.date;
  const shown = adjusted && preview ? preview.template : template;
  const doneToday = done.some((x) => x.date === day && x.templateId === template?.id);
  const history = [
    ...done.filter((s) => s.metrics).map((s) => ({ id: s.id, at: s.startedAt, icon: 'barbell-outline' as const, title: templates.find((t) => t.id === s.templateId)?.title ?? 'Treino',
      note: `${brDate(s.date)} · ${mmss(s.metrics!.durationSec)} · ${fmtInt(s.metrics!.volumeKg)} kg`, to: `/treino/resumo/${s.id}` })),
    ...runs.map((x) => ({ id: x.id, at: x.startedAt, icon: 'navigate-outline' as const, title: `Corrida de ${fmt1(x.metrics.distanceM / 1000)} km`,
      note: `${brDate(x.date)} · ${mmss(x.metrics.activeSec)} · ${paceLabel(x.metrics.paceSec)} /km`, to: `/corrida/${x.id}` })),
  ].sort((a, b) => b.at - a.at);

  return (
    <Screen>
      <TopBar title="Treino" note={streakLabel(streak)} right={<HubActions />} />
      <Columns main={<>
        {open.map((s) => (
          <Card key={s.id} style={{ marginBottom: 12 }} onPress={() => router.push(`/treino/sessao/${s.templateId}`)}>
            <Muted num>{s.sets.filter((x) => x.done).length} de {s.sets.length} séries feitas</Muted>
            <Txt size={22} weight="semibold">Retomar {templates.find((t) => t.id === s.templateId)?.title ?? 'treino'}</Txt>
          </Card>
        ))}
        {shown && isTrainingDay && !open.some((s) => s.templateId === shown.id) ? (
          <Card style={{ padding: 22 }}>
            <Muted size={14}>{day === now.date ? 'Hoje' : longDate(day)}</Muted>
            <Txt size={34} weight="bold" style={{ marginTop: 6 }}>{shown.title}</Txt>
            <Muted num>{shown.exercises.length} exercícios · {shown.exercises.reduce((n, e) => n + e.sets.length, 0)} séries · ~{shown.estMin} min</Muted>
            <View style={{ marginTop: 14 }}>
              {shown.exercises.slice(0, 4).map((e) => (
                <Row key={e.id} style={{ gap: 12, minHeight: 38 }}>
                  <Txt style={{ flex: 1 }} numberOfLines={1}>{e.name}</Txt>
                  <Muted num>{e.sets.length} × {e.sets[0]?.reps}</Muted>
                </Row>
              ))}
              {shown.exercises.length > 4 ? <Muted size={13}>e mais {shown.exercises.length - 4}</Muted> : null}
            </View>
            <Gap h={18} />
            {doneToday ? <Row style={{ gap: 6 }}><Icon name="checkmark" size={18} color={colors.accent} /><Txt weight="medium">Feito</Txt></Row>
              : <Button title="Iniciar treino" onPress={() => router.push(`/treino/sessao/${shown.id}`)} disabled={day !== now.date} />}
          </Card>
        ) : !isTrainingDay ? (
          <Card style={{ padding: 22 }}>
            <Muted size={14}>{day === now.date ? 'Hoje' : longDate(day)}</Muted>
            <Txt size={34} weight="bold" style={{ marginTop: 6 }}>Descanso</Txt>
            <Muted>O descanso faz parte do plano e não quebra sua sequência.</Muted>
          </Card>
        ) : null}
        {r && r.level !== 'normal' && day === now.date && isTrainingDay && !doneToday && preview?.changes.length ? (
          <ListItem title={adjusted ? 'Versão mais leve aplicada' : r.message} subtitle={adjusted ? `${r.volumeCutPct}% menos volume` : 'Ver a versão mais leve'}
            onPress={adjusted ? undefined : () => setShowAdjust(true)} />
        ) : null}
        <Gap h={12} />
        <Card onPress={() => router.push('/corrida')}>
          <Row style={{ gap: 14 }}>
            <Icon name="navigate-outline" size={24} color={colors.accent} />
            <View style={{ flex: 1 }}><Txt size={18} weight="semibold">{running ? 'Voltar para a corrida' : 'Correr'}</Txt><Muted size={14}>Distância, ritmo e trajeto por GPS</Muted></View>
            <Icon name="chevron-forward" size={16} color={colors.textDim} />
          </Row>
        </Card>

        <Section title="Séries por músculo na semana" right={<Muted size={13} num>referência: {WEEKLY_SETS}</Muted>} />
        {!Object.keys(muscles).length ? <Muted>As séries que você concluir aparecem aqui.</Muted>
          : Object.entries(muscles).sort((a, b) => b[1] - a[1]).map(([m, n]) => (
            <Row key={m} style={{ gap: 12, minHeight: 40 }}>
              <Txt style={{ width: 104 }}>{m}</Txt>
              <View style={{ flex: 1 }}><Bar value={n / WEEKLY_SETS} color={colors.heat} height={8} /></View>
              <Txt num weight="semibold" style={{ width: 34, textAlign: 'right' }}>{n.toLocaleString('pt-BR')}</Txt>
            </Row>
          ))}
      </>} detail={<>
        <Gap h={16} />
        <MonthGrid today={now.date} selected={day} onSelect={setDay} done={(d) => days.has(d)} planned={(d) => profile.trainingDays.includes(weekdayOf(d))} />
        <Row style={{ gap: 12, marginTop: 14 }}>
          <Card style={{ flex: 1 }}><Txt size={30} weight="bold" num>{perWeek[0]}<Muted size={15}> de {goal}</Muted></Txt><Muted size={13}>dias na semana</Muted></Card>
          <Card style={{ flex: 1 }}><Txt size={30} weight="bold" num>{fmtInt(minutes)}</Txt><Muted size={13}>minutos na semana</Muted></Card>
        </Row>
        <Section title="Fichas" right={<Button title="Nova" icon="add" variant="ghost" small onPress={() => router.push('/treino/ficha/novo')} />} />
        {templates.map((t) => (
          <ListItem key={t.id} left={<Txt weight="semibold" center color={colors.textMuted} style={{ width: 20 }}>{t.letter}</Txt>}
            title={t.title} subtitle={`${t.exercises.length} exercícios · ~${t.estMin} min`} onPress={() => router.push(`/treino/ficha/${t.id}`)} />
        ))}
        <ListItem left={<Icon name="barbell-outline" color={colors.textMuted} />} title="Exercícios" onPress={() => router.push('/treino/biblioteca')} />
        <Section title="Histórico" />
        {!history.length && <Muted>Treinos e corridas concluídos aparecem aqui.</Muted>}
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
