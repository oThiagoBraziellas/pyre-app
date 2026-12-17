import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { adjustLoad, sessionMetrics } from '@/engines';
import { changeRest, restLeft, toggleRest, type RestClock } from '@/engines/workoutClock';
import type { Session } from '@/state/models';
import { computeSleep } from '@/state/plan';
import { useStore } from '@/state/store';
import { fmt1, mmss, todayISO } from '@/state/time';
import { LineChart } from '@/ui/charts';
import { Button, Card, Field, Gap, Icon, IconButton, Muted, ProgressTop, Row, Screen, Sheet, Txt } from '@/ui/components';
import { setBlockStatus } from '@/ui/hooks';
import { ExerciseDemonstration } from '@/ui/Mannequin';
import { colors } from '@/ui/theme';

type SetRow = Session['sets'][number];
type Workout = Session & { rest?: RestClock; current?: string; pausedAt?: number; pausedMs?: number; notes?: string };

export default function Player() {
  useKeepAwake();
  const { id } = useLocalSearchParams<{ id: string }>();
  const base = useStore(s => s.data.templates[id]);
  const settings = useStore(s => s.data.settings.main);
  const sessions = useStore(s => s.data.sessions);
  const plan = useStore(s => s.data.blocks[todayISO()]);
  const put = useStore(s => s.put);
  const profile = useStore(s => s.data.profile.me);
  const [editing, setEditing] = useState<SetRow | null>(null);
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');
  const [finishing, setFinishing] = useState(false);
  const [notes, setNotes] = useState('');
  const [now, setNow] = useState(Date.now);

  const session: Workout | undefined = useMemo(() => Object.values(sessions)
    .filter(x => x.templateId === id && !x.endedAt).sort((a, b) => b.startedAt - a.startedAt)[0], [sessions, id]);

  useEffect(() => {
    if (finishing || !base || session || !profile?.weightKg || !settings) return;
    const store = useStore.getState();
    if (Object.values(store.data.sessions).some(s => s.templateId === id && !s.endedAt)) return;
    const tpl = plan?.loadAdjusted ? adjustLoad(base, computeSleep(settings).readiness).template : base;
    const sets = tpl.exercises.flatMap(e => e.sets.map((s, i) => ({
      exerciseId: e.id, name: e.name, weightKg: s.weightKg ?? 0, reps: s.reps, done: false, setIndex: i, restSec: s.restSec,
    })));
    if (sets.length) put('sessions', { id: 'ses-' + Date.now().toString(36), templateId: id, date: todayISO(),
      startedAt: Date.now(), endedAt: null, sets, metrics: null, adjusted: !!plan?.loadAdjusted });
  }, [finishing, base, id, session, profile, settings, plan?.loadAdjusted, put]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (!profile?.weightKg || !settings || (!session && !base) || (session ? !session.sets.length : !base.exercises.some(e => e.sets.length))) {
    return <Screen><Gap /><Muted>Esta ficha não está disponível.</Muted><Button title="Ver treinos" onPress={() => router.replace('/treino')} /></Screen>;
  }
  if (!session) return <Screen><Muted>Preparando treino…</Muted></Screen>;

  // A ficha pode ter sido editada desde o início. A sessão guarda sua própria sequência.
  const ids = Array.from(new Set(session.sets.map(r => r.exerciseId)));
  const current = session.current && ids.includes(session.current) ? session.current : session.sets.find(r => !r.done)?.exerciseId ?? ids[0];
  const index = ids.indexOf(current);
  const rows = session.sets.filter(r => r.exerciseId === current);
  const name = rows[0].name;
  const next = session.sets.find(r => r.exerciseId === ids[index + 1]);
  const active = rows.find(r => !r.done);
  const history = Object.values(sessions).filter(x => x.endedAt && x.id !== session.id).sort((a, b) => a.startedAt - b.startedAt);
  const previous = history.map(h => h.sets.filter(r => r.name === name && r.done)).filter(r => r.length);
  const tops = previous.map(sets => Math.max(...sets.map(s => s.weightKg))).slice(-6);
  const last = previous[previous.length - 1];
  const done = session.sets.filter(s => s.done).length;
  const total = session.sets.length;
  const elapsed = Math.max(0, Math.floor(((session.pausedAt ?? now) - session.startedAt - (session.pausedMs ?? 0)) / 1000));
  const rest = session.rest;
  const left = rest ? restLeft(rest, now) : 0;
  const save = (patch: Partial<Workout>) => put('sessions', { ...session, ...patch });
  const complete = (row: SetRow) => {
    const at = Date.now();
    setNow(at);
    save({ current, sets: session.sets.map(r => r === row ? { ...r, done: !r.done } : r),
      rest: !row.done && row.restSec ? { total: row.restSec, deadline: at + row.restSec * 1000 } : undefined });
  };
  const add = () => {
    const row = rows[rows.length - 1];
    save({ current, sets: [...session.sets, { ...row, done: false, setIndex: row.setIndex + 1 }] });
  };
  const kg = Number(weight.replace(',', '.'));
  const valid = /^\d{1,4}([.,]\d{1,2})?$/.test(weight) && /^\d{1,4}$/.test(reps) && Number(reps) > 0;
  const finish = () => {
    if (!done || !profile.weightKg) return;
    const prior = history.filter(h => h.templateId === id).pop();
    const previousTops: Record<string, number> = {};
    for (const s of prior?.sets ?? []) if (s.done) {
      const match = session.sets.find(x => x.name === s.name);
      if (match) previousTops[match.exerciseId] = Math.max(previousTops[match.exerciseId] ?? 0, s.weightKg);
    }
    const metrics = sessionMetrics(session.sets, total, elapsed, profile.weightKg, prior?.metrics?.volumeKg ?? null, previousTops);
    save({ endedAt: Date.now(), metrics, notes: notes.trim(), rest: undefined });
    const block = useStore.getState().data.blocks[session.date]?.blocks.find(b => b.id === 'train-' + id);
    if (block) setBlockStatus(session.date, block.id, 'feito', 'Treino concluído.');
    router.replace('/treino/resumo/' + session.id);
  };
  const askFinish = () => { setNotes(session.notes ?? ''); setFinishing(true); };
  const go = (i: number) => save({ current: ids[i] });
  if (session.pausedAt) return (
    <Screen>
      <Gap h={30} /><Txt weight="bold" size={26}>Treino pausado</Txt><Gap />
      <Muted>{name} · {done} de {total} séries</Muted><Gap />
      <Button title="Retomar treino" onPress={() => {
        const at = Date.now();
        setNow(at);
        save({ pausedMs: (session.pausedMs ?? 0) + at - session.pausedAt!, pausedAt: undefined });
      }} />
      <Gap /><Button title="Voltar para treinos" variant="outline" onPress={() => router.replace('/treino')} />
    </Screen>
  );

  return (
    <Screen footer={
      <Row style={{ gap: 12 }}>
        <IconButton name="add" label="Adicionar série" onPress={add} />
        {active ? <Button title={'Concluir ' + (active.setIndex + 1) + 'ª série'} onPress={() => complete(active)} flex />
          : next ? <Button title="Próximo exercício" iconRight="arrow-forward" flex onPress={() => go(index + 1)} />
          : <Button title="Finalizar treino" variant="accent" flex onPress={askFinish} />}
      </Row>
    }>
      <Gap /><ProgressTop value={done / total} />
      <Row style={{ gap: 8, paddingVertical: 12 }}>
        <IconButton name="chevron-back" label="Voltar aos treinos" onPress={() => router.replace('/treino')} />
        <View style={{ flex: 1 }}><Txt weight="bold" num>{mmss(elapsed)}</Txt><Muted size={12}>{done}/{total} séries</Muted></View>
        <IconButton name="pause" label="Pausar treino" onPress={() => save({ pausedAt: Date.now() })} />
        <Button title="Finalizar" variant="outline" small disabled={!done} onPress={askFinish} />
      </Row>
      <Row style={{ gap: 8, marginBottom: 12 }}>
        {index > 0 && <IconButton name="chevron-back" label="Exercício anterior" onPress={() => go(index - 1)} />}
        <View style={{ flex: 1 }}>
          <Muted size={13}>Exercício {index + 1} de {ids.length}</Muted>
          <Txt size={23} weight="bold">{name}</Txt>
        </View>
        {next && <IconButton name="chevron-forward" label="Próximo exercício" onPress={() => go(index + 1)} />}
      </Row>
      <ExerciseDemonstration key={current} name={name} />
      <Gap />
      {rest && left > 0 ? <Card highlight style={{ marginBottom: 12 }}>
        <Muted>Descanso</Muted>
        <Txt weight="bold" size={36} num>{mmss(left)}</Txt>
        <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 }}>
          <Button title="−15 s" variant="ghost" small onPress={() => save({ rest: changeRest(rest, -15, Date.now()) })} />
          <Button title={rest.pausedAt ? 'Retomar' : 'Pausar'} small onPress={() => save({ rest: toggleRest(rest, Date.now()) })} />
          <Button title="+15 s" variant="ghost" small onPress={() => save({ rest: changeRest(rest, 15, Date.now()) })} />
        </Row>
      </Card> : null}
      <Muted size={13}>Toque nos valores para editar a série.</Muted>
      {rows.map((r, i) => (
        <Row key={r.setIndex} style={{ gap: 10, borderBottomWidth: 1, borderBottomColor: colors.border, paddingVertical: 6 }}>
          <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: r.done }} accessibilityLabel={'Marcar série ' + (i + 1)}
            style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} onPress={() => complete(r)}>
            <Icon name={r.done ? 'checkmark-circle' : r === active ? 'play-circle' : 'ellipse-outline'} size={26} color={r.done ? colors.ok : colors.text} />
          </Pressable>
          <Pressable accessibilityRole="button" style={{ flex: 1, minHeight: 44, justifyContent: 'center' }} onPress={() => {
            setEditing(r); setWeight(String(r.weightKg)); setReps(String(r.reps));
          }}>
            <Txt weight="medium" num>{i + 1}ª · {r.weightKg ? fmt1(r.weightKg) + ' kg' : 'PC'} × {r.reps}</Txt>
            {last?.[i] && <Muted size={12}>Anterior · {fmt1(last[i].weightKg)} kg × {last[i].reps}</Muted>}
          </Pressable>
          <Muted size={13} num>{r.restSec} s</Muted>
        </Row>
      ))}
      <Gap />
      {next && <Muted>Em seguida · {next.name}</Muted>}
      {tops.length > 1 && Math.max(...tops) > 0 && <Card style={{ marginTop: 14 }}>
        <Txt weight="semibold">Maior carga por sessão</Txt>
        <LineChart values={tops} height={130} startLabel={fmt1(tops[0])} endLabel={fmt1(tops[tops.length - 1]) + ' kg'} />
      </Card>}
      <Sheet visible={!!editing} onClose={() => setEditing(null)}>
        <Txt weight="bold" size={20}>Editar série</Txt><Gap />
        <Muted>Carga (kg) · zero para peso corporal</Muted>
        <Field label="Carga" keyboardType="decimal-pad" value={weight} onChangeText={setWeight} /><Gap />
        <Muted>Repetições</Muted><Field label="Repetições" keyboardType="numeric" value={reps} onChangeText={setReps} /><Gap />
        <Button title="Salvar série" disabled={!valid} onPress={() => {
          save({ current, sets: session.sets.map(r => r === editing ? { ...r, weightKg: kg, reps: Number(reps) } : r) }); setEditing(null);
        }} />
        {rows.length > 1 && editing && !editing.done && <Button title="Remover série" variant="danger" onPress={() => {
          let n = 0;
          save({ current, sets: session.sets.filter(r => r !== editing).map(r => r.exerciseId === current ? { ...r, setIndex: n++ } : r) }); setEditing(null);
        }} />}
        <Button title="Cancelar" variant="outline" onPress={() => setEditing(null)} />
      </Sheet>
      <Sheet visible={finishing} onClose={() => setFinishing(false)}>
        <Txt weight="bold" size={21}>Finalizar treino?</Txt><Gap />
        <Muted>{done} de {total} séries feitas. O resumo inclui apenas as concluídas.</Muted><Gap />
        <Field value={notes} onChangeText={setNotes} placeholder="Anotações opcionais" /><Gap />
        <Button title="Concluir treino" variant="accent" onPress={finish} /><Gap />
        <Button title="Continuar treinando" variant="outline" onPress={() => setFinishing(false)} />
      </Sheet>
    </Screen>
  );
}
