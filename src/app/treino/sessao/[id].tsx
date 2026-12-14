import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { adjustLoad, sessionMetrics } from '@/engines';
import type { WorkoutTemplate } from '@/engines/types';
import type { Session } from '@/state/models';
import { computeSleep } from '@/state/plan';
import { useStore } from '@/state/store';
import { fmt1, mmss, todayISO } from '@/state/time';
import { LineChart, Ring } from '@/ui/charts';
import { Button, Card, Chip, Gap, Icon, IconButton, Muted, ProgressTop, Row, Screen, Txt } from '@/ui/components';
import { setBlockStatus } from '@/ui/hooks';
import { Mannequin } from '@/ui/Mannequin';
import { colors } from '@/ui/theme';

type SetRow = Session['sets'][number];

export default function Player() {
  useKeepAwake(); // "Tela acesa"
  const { id } = useLocalSearchParams<{ id: string }>();
  const base = useStore((s) => s.data.templates[id]);
  const settings = useStore((s) => s.data.settings.main);
  const sessions = useStore((s) => s.data.sessions);
  const plan = useStore((s) => s.data.blocks[todayISO()]);
  const put = useStore((s) => s.put);
  const profile = useStore((s) => s.data.profile.me);

  const tpl: WorkoutTemplate | undefined = useMemo(() => {
    if (!base || !settings) return base;
    return plan?.loadAdjusted ? adjustLoad(base, computeSleep(settings).readiness).template : base;
  }, [base, settings, plan?.loadAdjusted]);

  const [session, setSession] = useState<Session | null>(null);
  const [exIdx, setExIdx] = useState(0);
  const [rest, setRest] = useState<{ total: number; left: number; paused: boolean } | null>(null);
  const [tick, setTick] = useState(0);

  // retoma sessão aberta de hoje ou cria uma nova
  useEffect(() => {
    if (!tpl || session) return;
    const open = Object.values(sessions).find((x) => x.templateId === tpl.id && x.date === todayISO() && !x.endedAt);
    if (open) { setSession(open); return; }
    const sets: SetRow[] = tpl.exercises.flatMap((e) => e.sets.map((s, i) => ({ exerciseId: e.id, name: e.name, weightKg: s.weightKg ?? 0, reps: s.reps, done: false, setIndex: i, restSec: s.restSec })));
    const s: Session = { id: `ses-${Date.now().toString(36)}`, templateId: tpl.id, date: todayISO(), startedAt: Date.now(), endedAt: null, sets, metrics: null, adjusted: !!plan?.loadAdjusted };
    setSession(s); put('sessions', s);
  }, [tpl, session, sessions, put, plan?.loadAdjusted]);

  useEffect(() => {
    const t = setInterval(() => {
      setTick((x) => x + 1);
      setRest((r) => (r && !r.paused ? (r.left <= 1 ? null : { ...r, left: r.left - 1 }) : r));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  if (!tpl || !session) return <Screen><Muted>Carregando…</Muted></Screen>;
  const ex = tpl.exercises[exIdx];
  const rows = session.sets.filter((s) => s.exerciseId === ex.id);
  const activeIdx = rows.findIndex((r) => !r.done);
  const history = Object.values(sessions).filter((x) => x.endedAt && x.id !== session.id).sort((a, b) => a.startedAt - b.startedAt);
  const tops = history.map((h) => Math.max(0, ...h.sets.filter((s) => s.name === ex.name && s.done).map((s) => s.weightKg))).filter((v) => v > 0).slice(-6);
  const currentTop = Math.max(0, ...rows.map((r) => r.weightKg));
  const prev = tops[tops.length - 1];
  const pct = prev && currentTop ? ((currentTop - prev) / prev) * 100 : null;

  const save = (s: Session) => { setSession(s); put('sessions', s); };
  const completeSet = (r: SetRow) => {
    save({ ...session, sets: session.sets.map((x) => (x === r ? { ...x, done: !x.done } : x)) });
    if (!r.done && r.restSec > 0) setRest({ total: r.restSec, left: r.restSec, paused: false });
  };
  const editSet = (r: SetRow, field: 'weightKg' | 'reps', d: number) => save({ ...session, sets: session.sets.map((x) => (x === r ? { ...x, [field]: Math.max(0, +(x[field] + d).toFixed(1)) } : x)) });
  const addSet = () => {
    const last = rows[rows.length - 1];
    save({ ...session, sets: [...session.sets, { ...last, done: false, setIndex: last.setIndex + 1 }] });
  };
  const finish = () => {
    const prevSame = history.filter((h) => h.templateId === tpl.id).pop();
    const prevTopBy: Record<string, number> = {};
    for (const s of prevSame?.sets ?? []) if (s.done) {
      const e = tpl.exercises.find((x) => x.name === s.name);
      if (e) prevTopBy[e.id] = Math.max(prevTopBy[e.id] ?? 0, s.weightKg);
    }
    const ended = Date.now();
    const metrics = sessionMetrics(session.sets, session.sets.length, Math.round((ended - session.startedAt) / 1000), profile?.weightKg ?? 75, prevSame?.metrics?.volumeKg ?? null, prevTopBy);
    put('sessions', { ...session, endedAt: ended, metrics });
    const p = useStore.getState().data.blocks[todayISO()];
    const b = p?.blocks.find((x) => x.id === `train-${tpl.id}`);
    if (b) setBlockStatus(todayISO(), b.id, 'feito', 'Treino concluído.');
    router.replace(`/treino/resumo/${session.id}`);
  };
  void tick;

  return (
    <Screen footer={
      <Row style={{ gap: 12 }}>
        <Button title="Série" icon="add" variant="ghost" onPress={addSet} />
        {exIdx < tpl.exercises.length - 1
          ? <Button title={`Próximo: ${tpl.exercises[exIdx + 1].name}`} iconRight="arrow-forward" flex onPress={() => { setExIdx(exIdx + 1); setRest(null); }} />
          : <Button title="Finalizar treino" variant="accent" flex onPress={finish} />}
      </Row>
    }>
      <Gap h={6} />
      <ProgressTop value={(exIdx + (activeIdx === -1 ? 1 : activeIdx / rows.length)) / tpl.exercises.length} />
      <Row style={{ gap: 12, paddingVertical: 14 }}>
        <IconButton name="chevron-back" label="Exercício anterior" onPress={() => (exIdx > 0 ? setExIdx(exIdx - 1) : router.back())} />
        <View style={{ borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}><Mannequin k={ex.mannequinKey} size={54} /></View>
        <View style={{ flex: 1 }}>
          <Txt size={19} weight="bold" numberOfLines={1}>{ex.name}</Txt>
          <Row style={{ gap: 6 }}><Muted size={13} num numberOfLines={1}>{exIdx + 1} de {tpl.exercises.length}</Muted><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.ok }} /><Muted size={13} numberOfLines={1}>Tela acesa</Muted></Row>
        </View>
        <Button title="Finalizar" variant="danger" small onPress={finish} />
      </Row>
      <Card>
        <Row style={{ gap: 10 }}>
          <Muted num>{prev ? `Anterior: ${fmt1(prev)} kg` : 'Primeira vez neste exercício'}</Muted>
          {pct !== null && pct !== 0 ? <Chip label={`${pct > 0 ? '+' : ''}${fmt1(pct)}%`} tone={pct > 0 ? 'ok' : 'muted'} /> : null}
        </Row>
        {currentTop > 0 ? <LineChart values={[...tops, currentTop].length > 1 ? [...tops, currentTop] : [currentTop * 0.95, currentTop]} height={130} startLabel={fmt1(tops[0] ?? currentTop)} endLabel={`${fmt1(currentTop)} kg`} /> : <Muted size={13} style={{ marginTop: 8 }}>Peso corporal.</Muted>}
      </Card>
      <View style={{ alignItems: 'center', marginVertical: 18 }}>
        <Ring progress={rest ? rest.left / rest.total : 0} size={200}>
          <Muted>{rest ? 'Descanso' : activeIdx === -1 ? 'Exercício completo' : 'Pronto'}</Muted>
          <Txt size={48} weight="bold" num>{rest ? mmss(rest.left) : mmss(0)}</Txt>
        </Ring>
        <Row style={{ gap: 10, marginTop: 14 }}>
          <Button title="-15s" variant="ghost" small disabled={!rest} onPress={() => setRest((r) => r && { ...r, left: Math.max(1, r.left - 15) })} />
          <Button title={rest?.paused ? 'Retomar' : 'Pausar'} icon={rest?.paused ? 'play' : 'pause'} variant="danger" small disabled={!rest} onPress={() => setRest((r) => r && { ...r, paused: !r.paused })} />
          <Button title="+15s" variant="ghost" small disabled={!rest} onPress={() => setRest((r) => r && { ...r, left: r.left + 15, total: Math.max(r.total, r.left + 15) })} />
        </Row>
      </View>
      <Txt size={17} weight="semibold" style={{ marginBottom: 10 }}>Séries</Txt>
      {rows.map((r, i) => {
        const active = i === activeIdx;
        return (
          <Card key={`${r.exerciseId}-${r.setIndex}-${i}`} style={{ marginBottom: 8, paddingVertical: 12, borderColor: active ? colors.accent : colors.border, backgroundColor: active ? 'rgba(225,6,0,0.08)' : colors.surface, opacity: !active && !r.done ? 0.7 : 1 }}>
            <Row style={{ gap: 10 }}>
              <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: r.done }} accessibilityLabel={`Concluir ${i + 1}ª série`} onPress={() => completeSet(r)} hitSlop={8}>
                <Icon name={r.done ? 'checkmark-circle' : active ? 'play-circle-outline' : 'ellipse-outline'} size={26} color={r.done ? colors.ok : active ? colors.accent : colors.textDim} />
              </Pressable>
              <Txt weight="semibold" style={{ width: 62 }}>{i + 1}ª Série</Txt>
              <Pressable onPress={() => editSet(r, 'weightKg', -2.5)} onLongPress={() => editSet(r, 'weightKg', 2.5)} accessibilityLabel="Carga: toque diminui, pressione longo aumenta" style={{ flex: 1 }}>
                <Muted num center>{r.weightKg ? `${fmt1(r.weightKg)} kg` : 'PC'}</Muted>
              </Pressable>
              <Row style={{ gap: 4 }}>
                <Pressable onPress={() => editSet(r, 'reps', -1)} hitSlop={6} accessibilityLabel="Menos uma repetição"><Icon name="remove-circle-outline" size={18} color={colors.textMuted} /></Pressable>
                <Muted num>{r.reps} reps</Muted>
                <Pressable onPress={() => editSet(r, 'reps', 1)} hitSlop={6} accessibilityLabel="Mais uma repetição"><Icon name="add-circle-outline" size={18} color={colors.textMuted} /></Pressable>
              </Row>
              <Muted num style={{ width: 40, textAlign: 'right' }}>{r.restSec}s</Muted>
            </Row>
          </Card>
        );
      })}
      <Row style={{ gap: 6, marginTop: 6 }}><Icon name="information-circle-outline" size={14} color={colors.textDim} /><Muted size={12}>Carga: toque reduz 2,5 kg, pressione longo aumenta.</Muted></Row>
    </Screen>
  );
}
