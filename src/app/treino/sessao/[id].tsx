import React, { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, useWindowDimensions, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { adjustLoad, afterSet, newRecords, pairGroups, platesPerSide, sessionMetrics, suggestLoad, warmup, type Effort } from '@/engines';
import { alertAt } from '@/state/notify';
import { amount, exerciseByName } from '@/state/catalog';
import { ExerciseLibrary } from '@/ui/ExerciseLibrary';
import { Ring } from '@/ui/Ring';
import { changeRest, restLeft, toggleRest, type RestClock } from '@/engines/workoutClock';
import type { Session } from '@/state/models';
import { computeSleep } from '@/state/plan';
import { useStore } from '@/state/store';
import { fmt1, mmss, todayISO } from '@/state/time';
import { LineChart } from '@/ui/charts';
import { Button, Card, Field, Gap, Icon, IconButton, Muted, Row, Screen, Sheet, Txt } from '@/ui/components';
import { setBlockStatus } from '@/ui/hooks';
import { ExerciseFigure, ExerciseThumb } from '@/ui/figure';
import { PyreFace, PyreHero } from '@/ui/mascot';
import { colors, radius } from '@/ui/theme';

type SetRow = Session['sets'][number];
type Workout = Session & { rest?: RestClock; current?: string; pausedAt?: number; pausedMs?: number; notes?: string };

const EFFORT: [Effort, string][] = [['facil', 'Fácil'], ['ok', 'No ponto'], ['dificil', 'Difícil']];
const load = (kg: number) => kg ? `${kg.toLocaleString('pt-BR')} kg` : 'Peso do corpo';

export default function Player() {
  const { width } = useWindowDimensions();
  const [swapping, setSwapping] = useState(false);
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  const { id } = useLocalSearchParams<{ id: string }>();
  const base = useStore(s => s.data.templates[id]);
  const settings = useStore(s => s.data.settings.main);
  const sessions = useStore(s => s.data.sessions);
  const plan = useStore(s => s.data.blocks[todayISO()]);
  const put = useStore(s => s.put);
  const profile = useStore(s => s.data.profile.me);
  const toast = useStore(s => s.showToast);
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
    const groups = pairGroups(tpl.exercises);
    const sets = tpl.exercises.flatMap(e => e.sets.map((s, i) => ({ pair: groups[e.id],
      exerciseId: e.id, name: e.name, weightKg: s.weightKg ?? 0, reps: s.reps, done: false, setIndex: i, restSec: s.restSec,
    })));
    if (sets.length) put('sessions', { id: 'ses-' + Date.now().toString(36), templateId: id, title: base.title, date: todayISO(),
      startedAt: Date.now(), endedAt: null, sets, metrics: null, adjusted: !!plan?.loadAdjusted });
  }, [finishing, base, id, session, profile, settings, plan?.loadAdjusted, put]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // O fim do descanso fica guardado na sessão e agendado no sistema: vale com a tela bloqueada.
  const deadline = session?.rest && !session.rest.pausedAt && !session.pausedAt ? session.rest.deadline : null;
  useEffect(() => {
    void alertAt('descanso', deadline, 'Descanso terminou', 'Hora da próxima série.');
    if (!deadline || deadline <= Date.now()) return;
    const t = setTimeout(() => { if (Platform.OS !== 'web') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); }, deadline - Date.now());
    return () => clearTimeout(t);
  }, [deadline]);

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
  const info = exerciseByName(name);
  const mate = rows[0].pair ? session.sets.find(r => r.pair === rows[0].pair && r.exerciseId !== current)?.name : undefined;
  const heat = !rows.some(r => r.done) && info?.kg ? warmup(rows[0].weightKg) : [];
  const plates = info?.equip === 'Barra' && active && active.weightKg >= 20 ? platesPerSide(active.weightKg) : null;
  const lastDone = rows.filter(r => r.done).pop();
  const target = base?.exercises.find(e => e.id === current)?.sets[0]?.reps ?? exerciseByName(name)?.reps ?? rows[0].reps;
  const lastDate = [...history].reverse().find(h => h.sets.some(r => r.name === name && r.done))?.startedAt;
  const tip = !lastDone && lastDate ? suggestLoad(previous, target, Math.floor((now - lastDate) / 86400000)) : null;
  const applied = !!tip && rows.every(r => r.weightKg === tip.weightKg && r.reps === tip.reps);
  const swap = (e: { key: string; name: string; kg: number | null; reps: number; restSec: number }) => {
    // Séries já feitas ficam com o exercício original.
    const newId = `${e.key}-${Date.now().toString(36)}`;
    let n = 0;
    save({ current: newId, sets: session.sets.map(r => r.exerciseId === current && !r.done
      ? { exerciseId: newId, name: e.name, weightKg: e.kg ?? 0, reps: e.reps, restSec: e.restSec, done: false, setIndex: n++, pair: r.pair } : r) });
    setSwapping(false);
  };
  const complete = (row: SetRow) => {
    const at = Date.now();
    setNow(at);
    const sets = session.sets.map(r => r === row ? { ...r, done: !r.done } : r);
    const after = row.done ? { current, rest: false } : afterSet(session.sets, row);
    save({ current: after.current, sets, rest: after.rest && row.restSec ? { total: row.restSec, deadline: at + row.restSec * 1000 } : undefined });
    if (row.done) return;
    const past = [...history.flatMap(h => h.sets), ...session.sets.filter(r => r.done)];
    if (newRecords([{ ...row, done: true }], past).length) toast(`Recorde no ${name}: ${row.weightKg ? `${load(row.weightKg)} × ` : ''}${amount(name, row.reps)}!`);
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
      <Gap h={30} /><PyreHero mood="pensando" size={240} color={colors.ember} style={{ alignSelf: 'center', marginBottom: 12 }} /><Txt weight="bold" size={34}>Treino pausado</Txt><Gap />
      <Muted>{name} · {done} de {total} séries</Muted><Gap />
      <Button title="Retomar treino" onPress={() => {
        const at = Date.now();
        setNow(at);
        save({ pausedMs: (session.pausedMs ?? 0) + at - session.pausedAt!, pausedAt: undefined });
      }} />
      <Gap /><Button title="Voltar para treinos" variant="outline" onPress={() => router.replace('/treino')} />
    </Screen>
  );

  const resting = !!rest && left > 0;
  const size = Math.min(width - 48, 320);
  return (
    <Screen footer={
      <Row style={{ gap: 12 }}>
        {active ? <Button title={resting ? 'Pular descanso' : `Concluir ${active.setIndex + 1}ª série`} variant={resting ? 'light' : 'primary'} flex
            onPress={() => resting ? save({ rest: undefined }) : complete(active)} />
          : next ? <Button title={`Ir para ${next.name}`} flex onPress={() => go(index + 1)} />
          : <Button title="Finalizar treino" flex onPress={askFinish} />}
      </Row>
    }>
      <Row style={{ gap: 4, paddingVertical: 10 }}>
        <View style={{ marginLeft: -14 }}><IconButton name="chevron-back" label="Voltar aos treinos" onPress={() => router.replace('/treino')} /></View>
        <View style={{ flex: 1 }}><Txt weight="semibold" num>{mmss(elapsed)}</Txt><Muted size={13} num>{done} de {total} séries</Muted></View>
        <IconButton name="pause" label="Pausar treino" onPress={() => save({ pausedAt: Date.now() })} />
        <Button title="Finalizar" variant="outline" small disabled={!done} onPress={askFinish} />
      </Row>
      <Row style={{ gap: 4 }}>
        <View style={{ width: 44, marginLeft: -14 }}>{index > 0 && <IconButton name="chevron-back" label="Exercício anterior" onPress={() => go(index - 1)} />}</View>
        <View style={{ flex: 1 }}>
          <Txt size={30} weight="bold" center>{name}</Txt>
          <Muted size={14} center num>Exercício {index + 1} de {ids.length}{mate ? ` · combinado com ${mate}` : ''}</Muted>
        </View>
        <View style={{ width: 44, marginRight: -14 }}>{next && <IconButton name="chevron-forward" label="Próximo exercício" onPress={() => go(index + 1)} />}</View>
      </Row>

      <View style={{ alignItems: 'center', paddingVertical: 22 }}>
        <Ring live size={size} stroke={14} to={resting ? colors.accent : colors.ember} segments={resting ? 1 : rows.length} color={resting ? colors.ember : colors.accent}
          value={resting ? left / rest!.total : rows.filter(r => r.done).length / rows.length}>
          {resting ? <>
            <PyreHero mood={left < 10 ? 'forca' : left % 30 < 15 ? 'feliz' : 'pensando'} size={size * 0.38} color={colors.ember} />
            <Muted style={{ marginTop: 10 }}>Descanso</Muted>
            <Txt size={56} weight="bold" num accessibilityRole="timer">{mmss(left)}</Txt>
            <Row style={{ gap: 4 }}>
              <Button title="−15" variant="ghost" small onPress={() => save({ rest: changeRest(rest!, -15, Date.now()) })} />
              <IconButton name={rest!.pausedAt ? 'play' : 'pause'} label={rest!.pausedAt ? 'Retomar descanso' : 'Pausar descanso'} onPress={() => save({ rest: toggleRest(rest!, Date.now()) })} />
              <Button title="+15" variant="ghost" small onPress={() => save({ rest: changeRest(rest!, 15, Date.now()) })} />
            </Row>
          </> : active ? <>
            <ExerciseFigure name={name} size={size * 0.52} label={`Demonstração de ${name}`} />
            <Muted size={14} num>Série {active.setIndex + 1} de {rows.length}</Muted>
            <Txt size={active.weightKg ? 40 : 24} weight="bold" num center>{load(active.weightKg)}</Txt>
            <Txt size={18} weight="semibold" num>{amount(name, active.reps)}</Txt>
          </> : <><PyreHero mood="forca" size={size * 0.56} /><Txt size={22} weight="bold" style={{ marginTop: 12 }}>Exercício feito</Txt></>}
        </Ring>
      </View>

      {lastDone && resting ? <View style={{ marginBottom: 18 }}>
        <Muted center size={14}>Como foi a última série?</Muted>
        <Row style={{ gap: 8, marginTop: 10 }}>
          {EFFORT.map(([value, label]) => {
            const on = lastDone.effort === value;
            return <Pressable key={value} accessibilityRole="radio" aria-checked={on}
              onPress={() => save({ sets: session.sets.map(r => r === lastDone ? { ...r, effort: on ? undefined : value } : r) })}
              style={{ flex: 1, minHeight: 46, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.text : colors.surface3 }}>
              <Txt weight="medium" color={on ? colors.onPrimary : colors.text}>{label}</Txt>
            </Pressable>;
          })}
        </Row>
      </View> : null}

      {tip && !applied ? <Card style={{ marginBottom: 14 }}>
        <Row style={{ gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Txt weight="semibold" num>Sugestão: {tip.weightKg ? `${load(tip.weightKg)} × ` : ''}{amount(name, tip.reps, !!tip.weightKg)}</Txt>
            <Muted size={14}>{tip.reason}</Muted>
          </View>
          <Button title="Usar" variant="outline" small onPress={() => save({ current, sets: session.sets.map(r => r.exerciseId === current && !r.done ? { ...r, weightKg: tip.weightKg, reps: tip.reps } : r) })} />
        </Row>
      </Card> : null}

      {heat.length ? <Card style={{ marginBottom: 14 }}><Row style={{ gap: 12 }}><PyreFace size={44} mood="curioso" />
        <View style={{ flex: 1 }}><Txt weight="semibold">Aqueça antes</Txt><Muted size={14} num>{heat.map(h => `${load(h.weightKg)} × ${h.reps}`).join('  ·  ')}</Muted></View></Row></Card> : null}
      {plates ? <Row style={{ gap: 6, flexWrap: 'wrap', marginBottom: 10 }}><Muted size={14}>{plates.onlyBar ? 'Só a barra de 20 kg' : 'Cada lado da barra de 20 kg:'}</Muted>
        {plates.plates.map((p, i) => <View key={i} style={{ minWidth: 34, height: 30, borderRadius: 15, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.accent, backgroundColor: colors.surface3 }}><Txt size={13} weight="bold" num>{p.toLocaleString('pt-BR')}</Txt></View>)}</Row> : null}
      {rows.map((r, i) => (
        <Row key={r.setIndex} style={{ gap: 10, borderBottomWidth: 1, borderBottomColor: colors.border, minHeight: 60 }}>
          <Pressable accessibilityRole="checkbox" aria-checked={r.done} accessibilityLabel={'Marcar série ' + (i + 1)}
            style={{ width: 44, height: 44, marginLeft: -10, alignItems: 'center', justifyContent: 'center' }} onPress={() => complete(r)}>
            <Icon name={r.done ? 'checkmark-circle' : 'ellipse-outline'} size={30} color={r.done || r === active ? colors.accent : colors.textDim} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`Editar série ${i + 1}: ${load(r.weightKg)}, ${r.reps} repetições`} style={{ flex: 1, minHeight: 44, justifyContent: 'center' }} onPress={() => {
            setEditing(r); setWeight(String(r.weightKg).replace('.', ',')); setReps(String(r.reps));
          }}>
            <Txt size={18} weight="semibold" num>{r.weightKg ? `${load(r.weightKg)} × ` : ''}{amount(name, r.reps, !!r.weightKg)}</Txt>
            {last?.[i] && <Muted size={13} num>Última vez: {last[i].weightKg ? `${load(last[i].weightKg)} × ` : ''}{amount(name, last[i].reps, !!last[i].weightKg)}</Muted>}
          </Pressable>
          <Icon name="create-outline" size={16} color={colors.textDim} />
        </Row>
      ))}
      <Row style={{ gap: 8, marginTop: 12 }}>
        <Button title="Mais uma série" icon="add" variant="ghost" small flex onPress={add} />
        {active ? <Button title="Trocar exercício" icon="swap-horizontal" variant="ghost" small flex onPress={() => setSwapping(true)} /> : null}
      </Row>
      {next && <Row style={{ gap: 14, marginTop: 16, borderWidth: 1.5, borderColor: colors.borderStrong, borderRadius: radius.lg, padding: 8 }}>
        <ExerciseThumb name={next.name} />
        <View style={{ flex: 1 }}><Muted size={14} num>A seguir · {session.sets.filter(r => r.exerciseId === next.exerciseId).length} × {amount(next.name, next.reps, true)}</Muted><Txt size={17} weight="bold" numberOfLines={1}>{next.name}</Txt></View>
        <IconButton name="play-skip-forward" label="Ir para o próximo exercício" onPress={() => go(index + 1)} />
      </Row>}
      <Gap />
      {info ? <Button title="Como fazer este exercício" icon="information-circle-outline" variant="outline" onPress={() => router.push(`/treino/exercicio/${info.key}`)} /> : null}
      {tops.length > 1 && Math.max(...tops) > 0 && <Card style={{ marginTop: 14 }}>
        <Txt weight="semibold">Maior carga por treino</Txt>
        <LineChart values={tops} height={130} startLabel={fmt1(tops[0])} endLabel={fmt1(tops[tops.length - 1]) + ' kg'} />
      </Card>}
      <Sheet visible={swapping} onClose={() => setSwapping(false)}>
        <Txt weight="semibold" size={20}>Trocar {name}</Txt>
        <Muted size={14}>Só hoje. Sua ficha não muda.</Muted><Gap />
        <ExerciseLibrary onAdd={swap} />
      </Sheet>
      <Sheet visible={!!editing} onClose={() => setEditing(null)}>
        <Txt weight="semibold" size={20}>Editar série</Txt><Gap />
        <Muted>Carga (kg) · zero para peso corporal</Muted>
        <Field label="Carga" keyboardType="decimal-pad" value={weight} onChangeText={setWeight} /><Gap />
        <Muted>{info?.unit === 's' ? 'Segundos' : info?.unit === 'min' ? 'Minutos' : 'Repetições'}</Muted><Field label="Repetições" keyboardType="numeric" value={reps} onChangeText={setReps} /><Gap />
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
        <Txt weight="semibold" size={21}>Finalizar treino?</Txt><Gap />
        <Muted>{done} de {total} séries feitas. O resumo inclui apenas as concluídas.</Muted><Gap />
        <Field value={notes} onChangeText={setNotes} placeholder="Anotações opcionais" /><Gap />
        <Button title="Concluir treino" onPress={finish} /><Gap />
        <Button title="Continuar treinando" variant="outline" onPress={() => setFinishing(false)} />
      </Sheet>
    </Screen>
  );
}
