import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { adjustLoad } from '@/engines';
import { templateForDay } from '@/state/plan';
import { putWithUndo, useList, useStore } from '@/state/store';
import { weekOf, weekdayOf } from '@/state/time';
import { Button, Card, Gap, Icon, ListItem, Muted, Row, Screen, Section, Sheet, TopBar, Txt } from '@/ui/components';
import { useDayPlan, useNow, useSleepState } from '@/ui/hooks';
import { fmtInt, mmss } from '@/state/time';
import { goBack } from '@/ui/nav';
import { WeekStrip } from '@/ui/WeekStrip';
import { colors } from '@/ui/theme';

export default function Treino() {
  const now = useNow();
  const profile = useStore((s) => s.data.profile.me);
  const templates = useList('templates').sort((a, b) => a.letter.localeCompare(b.letter));
  const sessions = useList('sessions');
  const plan = useDayPlan(now.date);
  const sleep = useSleepState();
  const [day, setDay] = useState(now.date);
  const [showAdjust, setShowAdjust] = useState(false);
  if (!profile) return null;

  const week = weekOf(now.date);
  const completed = sessions.filter(s => !!s.endedAt).sort((a, b) => b.startedAt - a.startedAt);
  const thisWeek = completed.filter(s => week.includes(s.date));
  const volume = thisWeek.reduce((sum, s) => sum + (s.metrics?.volumeKg ?? 0), 0);
  const open = sessions.filter(s => !s.endedAt).sort((a,b) => b.startedAt - a.startedAt);
  const { template, isTrainingDay } = templateForDay(day, profile);
  const adjusted = plan?.loadAdjusted && day === now.date;
  const r = sleep?.readiness;
  const preview = template && r ? adjustLoad(template, r) : null;
  const shown = adjusted && preview ? preview.template : template;
  const doneToday = sessions.some((x) => x.date === day && x.endedAt && x.templateId === template?.id);

  const applyAdjust = () => {
    if (!plan) return;
    putWithUndo('blocks', { ...plan, loadAdjusted: true }, `Treino reduzido em ${r?.volumeCutPct}% hoje.`);
    setShowAdjust(false);
  };

  return (
    <Screen>
      <TopBar title="Treino" onBack={() => goBack('/performance')} right={<Button title="Nova ficha" icon="add" variant="outline" small onPress={() => router.push('/treino/ficha/novo')} />} />
      <WeekStrip days={week} today={now.date} selected={day} onSelect={setDay}
        planned={(d) => profile.trainingDays.includes(weekdayOf(d))} done={(d) => completed.some((s) => s.date === d)} />
      <Gap h={16} />
      {r && r.level !== 'normal' && day === now.date && isTrainingDay && preview?.changes.length ? (
        <Card style={{ marginBottom: 12 }} onPress={adjusted ? undefined : () => setShowAdjust(true)}>
          <Row style={{ gap: 10 }}>
            <Icon name="warning-outline" color={colors.text} />
            <View style={{ flex: 1 }}>
              <Txt weight="semibold">Prontidão: aliviar {r.volumeCutPct}% hoje</Txt>
              <Muted size={14} num>{adjusted ? 'Ajuste aplicado. Desfazer pelo aviso ou reabra a ficha.' : r.message}</Muted>
            </View>
            {!adjusted ? <Txt weight="semibold">Aplicar</Txt> : <Icon name="checkmark" color={colors.textMuted} />}
          </Row>
        </Card>
      ) : null}

      {open.map(s => (
        <Card key={s.id} style={{ marginBottom: 12 }} onPress={() => router.push(`/treino/sessao/${s.templateId}`)}>
          <Muted num>{s.date.split('-').reverse().join('/')} · {s.sets.filter(r => r.done).length}/{s.sets.length} séries</Muted>
          <Txt size={20} weight="semibold">Retomar {templates.find(t => t.id === s.templateId)?.title ?? 'treino'}</Txt>
        </Card>
      ))}
      {shown && isTrainingDay && !open.some(s => s.templateId === shown.id) ? (
        <Card>
          <Txt size={24} weight="semibold">{shown.title}</Txt>
          <Muted num>Treino {shown.letter} · {shown.exercises.length} exercícios · ~{shown.estMin} min</Muted>
          <Gap h={18} />
          {doneToday ? <Row style={{ gap: 6 }}><Icon name="checkmark" size={18} color={colors.textMuted} /><Muted>Concluído hoje</Muted></Row> : (
            <Button title="Iniciar treino" onPress={() => router.push(`/treino/sessao/${shown.id}`)} disabled={day !== now.date} />
          )}
        </Card>
      ) : (
        !isTrainingDay ? <Card><Txt size={18} weight="semibold">Dia de descanso</Txt><Muted>Sem treino programado para esta data.</Muted></Card> : null
      )}
      <Row style={{ gap: 10, marginTop: 24 }}>
        <View style={{ flex: 1 }}><Muted size={13}>Nesta semana</Muted><Txt num weight="semibold" size={20}>{thisWeek.length} de {profile.trainingDays.length} treinos</Txt></View>
        <View style={{ flex: 1 }}><Muted size={13}>Volume registrado</Muted><Txt num weight="semibold" size={20}>{fmtInt(volume)} kg</Txt></View>
      </Row>

      <Section title="Fichas" />
      {templates.map((t) => (
        <ListItem key={t.id} left={<Txt weight="semibold" center color={colors.textMuted} style={{ width: 20 }}>{t.letter}</Txt>}
          title={t.title} subtitle={`${t.exercises.length} exercícios · ~${t.estMin} min`} onPress={() => router.push(`/treino/ficha/${t.id}`)} />
      ))}
      <ListItem left={<Icon name="barbell-outline" color={colors.textMuted} />} title="Biblioteca de exercícios" onPress={() => router.push('/treino/biblioteca')} />

      <Section title="Histórico" />
      {!completed.length && <Muted>Seus treinos concluídos aparecerão aqui.</Muted>}
      {completed.filter(s => s.metrics).slice(0, 8).map(s => (
        <ListItem key={s.id} title={templates.find(t => t.id === s.templateId)?.title ?? 'Treino'}
          subtitle={s.date.split('-').reverse().join('/') + ' · ' + mmss(s.metrics!.durationSec) + ' · ' + fmtInt(s.metrics!.volumeKg) + ' kg'}
          onPress={() => router.push(`/treino/resumo/${s.id}`)} />
      ))}
      <Sheet visible={showAdjust} onClose={() => setShowAdjust(false)}>
        <Txt size={22} weight="semibold">Ajuste por prontidão</Txt>
        <Muted style={{ marginTop: 4 }} num>{r?.message}</Muted>
        <Gap h={14} />
        {preview?.changes.map((c, i) => (
          <Row key={i} style={{ paddingVertical: 14, gap: 6, borderBottomWidth: 1, borderColor: colors.border }}>
              <Txt style={{ flex: 1 }} weight="semibold" numberOfLines={1}>{c.name}</Txt>
              <Txt num color={colors.textDim} style={{ textDecorationLine: 'line-through' }}>{c.field === 'sets' ? `${c.before} séries` : `${c.before} kg`}</Txt>
              <Icon name="arrow-forward" size={14} color={colors.textDim} />
              <Txt num weight="semibold"> {c.field === 'sets' ? `${c.after} séries` : `${c.after} kg`}</Txt>
          </Row>
        ))}
        <Row style={{ gap: 12, marginTop: 12 }}>
          <Button title="Cancelar" variant="outline" flex onPress={() => setShowAdjust(false)} />
          <Button title="Aplicar" flex onPress={applyAdjust} />
        </Row>
      </Sheet>
    </Screen>
  );
}
