import React, { useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { adjustLoad } from '@/engines';
import { exerciseByName } from '@/state/catalog';
import { MuscleHistory } from '@/ui/MuscleMap';
import { lastTrained } from '@/engines/muscleHistory';
import { Mannequin } from '@/ui/Mannequin';
import { templateForDay } from '@/state/plan';
import { putWithUndo, useList, useStore } from '@/state/store';
import { WEEK_SHORT, weekOf, weekdayOf } from '@/state/time';
import { Button, Card, Gap, Icon, ListItem, LogoP, Muted, Row, Screen, Sheet, Txt } from '@/ui/components';
import { useDayPlan, useNow, useSleepState } from '@/ui/hooks';
import { fmtInt, mmss } from '@/state/time';
import { colors, radius } from '@/ui/theme';

export default function Treino() {
  const compact = useWindowDimensions().width < 360;
  const now = useNow();
  const profile = useStore((s) => s.data.profile.me);
  const templates = useList('templates').sort((a, b) => a.letter.localeCompare(b.letter));
  const sessions = useList('sessions');
  const plan = useDayPlan(now.date);
  const sleep = useSleepState();
  const [day, setDay] = useState(now.date);
  const [showMuscles, setShowMuscles] = useState(false);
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
  const pose = shown?.exercises.map(e => exerciseByName(e.name)?.mannequin).find(Boolean);
  const doneToday = sessions.some((x) => x.date === day && x.endedAt && x.templateId === template?.id);

  const applyAdjust = () => {
    if (!plan) return;
    putWithUndo('blocks', { ...plan, loadAdjusted: true }, `Treino reduzido em ${r?.volumeCutPct}% hoje.`);
    setShowAdjust(false);
  };

  return (
    <Screen>
      <Row style={{ paddingTop: 12, gap: 12 }}>
        <LogoP size={28} />
        <Txt size={30} weight="bold" style={{ flex: 1 }}>Treino</Txt>
        <Button title="Nova ficha" icon="add" variant="outline" small onPress={() => router.push('/treino/ficha/novo')} />
      </Row>
      <Row style={{ justifyContent: 'space-between', marginTop: 18 }}>
        {week.map((d) => {
          const on = d === day; const training = profile.trainingDays.includes(weekdayOf(d));
          return (
            <Pressable key={d} onPress={() => setDay(d)} accessibilityRole="button" accessibilityState={{ selected: on }} aria-selected={on}
              style={{ flex: 1, paddingVertical: 8, borderRadius: radius.sm, alignItems: 'center', backgroundColor: on ? colors.accent : 'transparent' }}>
              <Txt size={13} color={on ? colors.text : colors.textMuted}>{WEEK_SHORT[weekdayOf(d)]}</Txt>
              <Txt size={17} weight="bold" num>{Number(d.slice(8))}</Txt>
              <View style={{ width: 4, height: 4, borderRadius: 2, marginTop: 3, backgroundColor: training && !on ? colors.accent : 'transparent' }} />
            </Pressable>
          );
        })}
      </Row>
      <Gap h={18} />
      {r && r.level !== 'normal' && day === now.date && isTrainingDay && preview?.changes.length ? (
        <Card accent style={{ paddingLeft: 22, marginBottom: 14 }} onPress={adjusted ? undefined : () => setShowAdjust(true)}>
          <Row style={{ gap: 10 }}>
            <Icon name="warning-outline" color={colors.text} />
            <View style={{ flex: 1 }}>
              <Txt size={17} weight="bold">Prontidão: aliviar {r.volumeCutPct}% hoje</Txt>
              <Muted size={14} num>{adjusted ? 'Ajuste aplicado. Desfazer pelo aviso ou reabra a ficha.' : r.message}</Muted>
            </View>
            {!adjusted ? <Txt weight="semibold" color={colors.text}>Aplicar ›</Txt> : <Icon name="checkmark" color={colors.ok} />}
          </Row>
        </Card>
      ) : null}

      {open.map((s, index) => (
        <Card highlight={index === 0} key={s.id} style={{ marginBottom: 12 }} onPress={() => router.push(`/treino/sessao/${s.templateId}`)}>
          <Muted num>{s.date.split('-').reverse().join('/')} · {s.sets.filter(r => r.done).length}/{s.sets.length} séries</Muted>
          <Txt size={20} weight="bold">Retomar {templates.find(t => t.id === s.templateId)?.title ?? 'treino'} →</Txt>
        </Card>
      ))}
      {shown && isTrainingDay && !open.some(s => s.templateId === shown.id) ? (
        <Card featured style={{ padding: 0 }}>
          <Row style={{ alignItems: 'stretch' }}>
            <View style={{ flex: 1, padding: 18 }}>
              <View style={{ alignSelf: 'flex-start', borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 }}>
                <Txt size={12} weight="semibold" color={colors.textMuted}>TREINO {shown.letter}</Txt>
              </View>
              <Txt size={26} weight="bold" style={{ marginTop: 12 }}>{shown.title}</Txt>
              <Muted num>{shown.exercises.length} exercícios · ~{shown.estMin} min</Muted>
              <Gap h={16} />
              {doneToday ? <Txt color={colors.ok}>Concluído hoje ✓</Txt> : (
                <Button title="Iniciar Treino" iconRight="arrow-forward" small onPress={() => router.push(`/treino/sessao/${shown.id}`)} style={{ alignSelf: 'flex-start' }} disabled={day !== now.date} />
              )}
            </View>
            {pose && profile.sex && <View style={{ alignSelf: 'center', marginRight: 8 }}><Mannequin k={pose} size={compact ? 62 : 90} /></View>}
          </Row>
        </Card>
      ) : (
        !isTrainingDay ? <Card><Txt size={18} weight="semibold">Dia de descanso</Txt><Muted>Sem treino programado para esta data.</Muted></Card> : null
      )}
      <Gap h={14} />
      <Row style={{ gap: 10 }}>
        <View style={{ flex: 1 }}><Muted size={13}>Nesta semana</Muted><Txt num weight="bold" size={21}>{thisWeek.length} treinos</Txt></View>
        <View style={{ flex: 1 }}><Muted size={13}>Volume registrado</Muted><Txt num weight="bold" size={21}>{fmtInt(volume)} kg</Txt></View>
      </Row>
      <Gap />
      <Button title="Atividade muscular" variant="outline" small onPress={() => setShowMuscles(true)} />
      <Sheet visible={showMuscles} onClose={() => setShowMuscles(false)}>
        <ScrollView>
          <Txt size={20} weight="bold">Atividade muscular</Txt>
          <Gap />
          {showMuscles && <MuscleHistory latest={lastTrained(completed, now.date)} today={now.date} />}
        </ScrollView>
        <Gap /><Button title="Fechar" small onPress={() => setShowMuscles(false)} />
      </Sheet>
      <Gap />
      <Button title="Biblioteca de exercícios" variant="ghost" icon="barbell-outline" onPress={() => router.push('/treino/biblioteca')} />
      <Gap />
      {templates.filter((t) => t.id !== shown?.id || !isTrainingDay).map((t) => (
        <View key={t.id} style={{ marginBottom: 10 }}>
          <ListItem title={`Treino ${t.letter} — ${t.title}`} subtitle={`${t.exercises.length} exercícios · ~${t.estMin} min`} onPress={() => router.push(`/treino/ficha/${t.id}`)} />
        </View>
      ))}
      {shown && isTrainingDay ? <Button title="Editar ficha do dia" variant="outline" small onPress={() => router.push(`/treino/ficha/${shown.id}`)} /> : null}

      <Gap h={24} />
      <Txt weight="bold" size={20}>Histórico</Txt>
      <Gap />
      {!completed.length && <Muted>Seus treinos concluídos aparecerão aqui.</Muted>}
      {completed.filter(s => s.metrics).slice(0, 8).map(s => (
        <ListItem key={s.id} title={templates.find(t => t.id === s.templateId)?.title ?? 'Treino'}
          subtitle={s.date.split('-').reverse().join('/') + ' · ' + mmss(s.metrics!.durationSec) + ' · ' + fmtInt(s.metrics!.volumeKg) + ' kg'}
          onPress={() => router.push(`/treino/resumo/${s.id}`)} />
      ))}
      <Sheet visible={showAdjust} onClose={() => setShowAdjust(false)}>
        <Txt size={22} weight="bold">Ajuste por prontidão</Txt>
        <Muted style={{ marginTop: 4 }} num>{r?.message}</Muted>
        <Gap h={14} />
        {preview?.changes.map((c, i) => (
          <Card key={i} style={{ marginBottom: 8, paddingVertical: 14 }}>
            <Row>
              <Txt style={{ flex: 1 }} weight="semibold" numberOfLines={1}>{c.name}</Txt>
              <Txt num color={colors.textDim} style={{ textDecorationLine: 'line-through' }}>{c.field === 'sets' ? `${c.before} séries` : `${c.before} kg`}</Txt>
              <Icon name="arrow-forward" size={16} color={colors.accent} />
              <Txt num weight="bold"> {c.field === 'sets' ? `${c.after} séries` : `${c.after} kg`}</Txt>
            </Row>
          </Card>
        ))}
        <Row style={{ gap: 12, marginTop: 12 }}>
          <Button title="Cancelar" variant="outline" flex onPress={() => setShowAdjust(false)} />
          <Button title="Aplicar" variant="accent" flex onPress={applyAdjust} />
        </Row>
      </Sheet>
    </Screen>
  );
}
