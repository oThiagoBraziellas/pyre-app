import { sheetOf } from '@/engines/routine';
import { nextPending } from '@/engines/flow';
import { blocksOf, insertExercise, moveExercise, removeExercise, replaceExercise, restoreExercise } from '@/engines/sessionEdit';
import React, { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { newRecords, pairGroups, platesPerSide, sessionMetrics, suggestLoad, nextSet, trocas, warmup, type Effort } from '@/engines';
import { alertAt } from '@/state/notify';
import { amount, exerciseByKey, exerciseByName, MOVES, toMove, type CatalogExercise } from '@/state/catalog';
import { ExerciseLibrary } from '@/ui/ExerciseLibrary';
import { changeRest, forgottenAt, restLeft, toggleRest, type RestClock } from '@/engines/workoutClock';
import { toggleSet } from '@/engines/watch';
import { vetoed } from '@/engines/brain';
import type { Session } from '@/state/models';
import { versionOf } from '@/state/plan';
import { useStore } from '@/state/store';
import { fmt1, mmss, todayISO } from '@/state/time';
import { BarChart } from '@/ui/charts';
import { Bar, Button, Card, Field, Gap, Icon, IconButton, Muted, Row, Screen, Sheet, Txt } from '@/ui/components';
import { setBlockStatus } from '@/ui/hooks';
import { ExerciseFigure, ExerciseThumb } from '@/ui/figure';
import { PyreHero } from '@/ui/mascot';
import { colors, radius } from '@/ui/theme';

type SetRow = Session['sets'][number];
type Workout = Session & { rest?: RestClock; current?: string; pausedAt?: number; pausedMs?: number; seenAt?: number; notes?: string };

const EFFORT: [Effort, string][] = [['facil', 'Fácil'], ['ok', 'No ponto'], ['dificil', 'Difícil']];
const load = (kg: number) => kg ? `${kg.toLocaleString('pt-BR')} kg` : 'Peso do corpo';

export default function Player() {
  const { width } = useWindowDimensions();
  /** Fechado, a lista do treino, a escolha de um exercício novo ou o id do que vai ser trocado. */
  const [panel, setPanel] = useState<'lista' | 'novo' | (string & {}) | null>(null);
  const [opened, setOpened] = useState<string>();
  const [removed, setRemoved] = useState<{ rows: SetRow[]; order: string[] }>();
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  const { id } = useLocalSearchParams<{ id: string }>();
  const base = useStore(s => s.data.templates[id]);
  const settings = useStore(s => s.data.settings.main);
  const sessions = useStore(s => s.data.sessions);
  const plan = useStore(s => s.data.blocks[todayISO()]);
  const feeling = useStore(s => s.data.checkins[todayISO()]);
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
    const variant = plan?.blocks.some(b=>b.kind==='treino' && sheetOf(b.id)===id && b.status!=='pulado') ? plan.variant : undefined;
    const tpl = versionOf(base, variant);
    const groups = pairGroups(tpl.exercises);
    const sets = tpl.exercises.flatMap(e => e.sets.map((s, i) => ({ pair: groups[e.id],
      exerciseId: e.id, name: e.name, weightKg: s.weightKg ?? 0, reps: s.reps, done: false, setIndex: i, restSec: s.restSec,
    })));
    if (sets.length) put('sessions', { id: 'ses-' + Date.now().toString(36), templateId: id, title: base.title, date: todayISO(),
      startedAt: Date.now(), endedAt: null, sets, metrics: null, adjusted: !!variant });
  }, [finishing, base, id, session, profile, settings, plan, put]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const stopped = session ? forgottenAt(session, now) : null;
  useEffect(() => {
    if (!session || stopped === null) return;
    const paused: Workout = { ...session, pausedAt: stopped, rest: undefined };
    put('sessions', paused);
    toast('O treino ficou aberto. Pausamos na última série feita.');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stopped]);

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
  const next = nextPending(session.sets, current);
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
  const tip = vetoed(feeling) ? null : !lastDone && lastDate ? suggestLoad(previous, target, Math.floor((now - lastDate) / 86400000)) : lastDone && active ? nextSet(lastDone, active) : null;
  const applied = !!tip && rows.filter(r => !r.done).every(r => r.weightKg === tip.weightKg && r.reps === tip.reps);
  const fresh = (e: CatalogExercise) => ({ id: `${e.key}-${Date.now().toString(36)}`, name: e.name, weightKg: e.kg ?? 0, reps: e.reps, restSec: e.restSec });
  const pick = (e: CatalogExercise) => {
    if (panel === 'novo') save({ current, sets: insertExercise(session.sets, current, fresh(e)) });
    else if (panel) save(replaceExercise(session.sets, current, panel, fresh(e)));
    setRemoved(undefined); setPanel('lista');
  };
  const reorder = (exercise: string, to: -1 | 1 | 'fim') => save(moveExercise(session.sets, current, exercise, to));
  const take = (exercise: string) => {
    setRemoved({ rows: session.sets.filter(r => r.exerciseId === exercise && !r.done), order: ids });
    save(removeExercise(session.sets, current, exercise));
  };
  const swapping = panel && panel !== 'lista' && panel !== 'novo' ? session.sets.find(r => r.exerciseId === panel)?.name : undefined;
  const swapInfo = swapping ? exerciseByName(swapping) : undefined;
  const complete = (row: SetRow) => {
    const at = Date.now();
    setNow(at);
    save(toggleSet(session.sets, row, current, at));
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
    const block = useStore.getState().data.blocks[session.date]?.blocks.find(b => b.kind === 'treino' && sheetOf(b.id) === id);
    if (block) setBlockStatus(session.date, block.id, 'feito', 'Treino concluído.');
    router.replace('/treino/resumo/' + session.id);
  };
  const askFinish = () => { setNotes(session.notes ?? ''); setFinishing(true); };
  const go = (exercise: string) => save({ current: exercise });
  if (session.pausedAt) return (
    <Screen>
      <Gap h={30} /><PyreHero mood="pensando" size={180} style={{ alignSelf: 'center', marginBottom: 12 }} /><Txt weight="bold" size={24}>Treino pausado</Txt><Gap />
      <Muted>{name} · {done} de {total} séries</Muted><Gap />
      <Button title="Retomar treino" onPress={() => {
        const at = Date.now();
        setNow(at);
        save({ pausedMs: (session.pausedMs ?? 0) + at - session.pausedAt!, pausedAt: undefined, seenAt: at });
      }} />
      <Gap /><Button title="Voltar para treinos" variant="outline" onPress={() => router.replace('/treino')} />
    </Screen>
  );

  const resting = !!rest && left > 0;
  const size = Math.min(width - 48, 190);
  const blocks = blocksOf(session.sets);
  return (
    <Screen footer={<View style={{ gap: 12 }}>
      {resting ? <View style={{ gap: 10 }}>
        <Row style={{ gap: 6 }}>
          <View style={{ flex: 1 }}><Muted size={14}>Descanso</Muted><Txt size={36} weight="bold" num accessibilityRole="timer">{mmss(left)}</Txt></View>
          <IconButton name={rest!.pausedAt ? 'play' : 'pause'} label={rest!.pausedAt ? 'Retomar descanso' : 'Pausar descanso'} onPress={() => save({ rest: toggleRest(rest!, Date.now()) })} />
          <Button title="−15" variant="ghost" small onPress={() => save({ rest: changeRest(rest!, -15, Date.now()) })} />
          <Button title="+15" variant="ghost" small onPress={() => save({ rest: changeRest(rest!, 15, Date.now()) })} />
        </Row>
        <Bar value={left / rest!.total} height={4} />
      </View> : null}
      <Row style={{ gap: 12 }}>
        {active ? <Button title={resting ? 'Pular descanso' : `Concluir ${active.setIndex + 1}ª série`} flex
            onPress={() => resting ? save({ rest: undefined }) : complete(active)} />
          : next ? <Button title={`Ir para ${next.name}`} flex onPress={() => go(next.exerciseId)} />
          : <Button title="Finalizar treino" flex onPress={askFinish} />}
      </Row>
    </View>}>
      <Row style={{ gap: 4, paddingTop: 10 }}>
        <View style={{ marginLeft: -14 }}><IconButton name="close" label="Voltar aos treinos" onPress={() => router.replace('/treino')} /></View>
        <IconButton name="pause" label="Pausar treino" onPress={() => save({ pausedAt: Date.now() })} />
        <View style={{ flex: 1 }}><Txt weight="bold" num center>{mmss(elapsed)}</Txt><Muted size={13} num center>{done} de {total} séries</Muted></View>
        <Button title="Finalizar" variant="outline" small disabled={!done} onPress={askFinish} />
      </Row>
      <Row aria-hidden style={{ gap: 5, marginTop: 12 }}>{ids.map(x => { const own = session.sets.filter(r => r.exerciseId === x); return (
        <View key={x} style={{ flex: 1, height: 4, borderRadius: 2, overflow: 'hidden', backgroundColor: colors.surface3 }}><View style={{ height: 4, borderRadius: 2, width: `${own.filter(r => r.done).length / own.length * 100}%`, backgroundColor: colors.text }} /></View>); })}</Row>

      <View style={{ alignItems: 'center', paddingVertical: 12 }}>
        <ExerciseFigure name={name} size={size} speed={active ? 1 : 0} label={`Demonstração de ${name}`} />
      </View>
      <Row style={{ gap: 8, alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}>
          <Txt size={28} weight="bold" accessibilityRole="header">{name}</Txt>
          <Muted size={14} num>{active ? '' : 'Feito · '}Exercício {index + 1} de {ids.length}{mate ? ` · combinado com ${mate}` : ''}</Muted>
        </View>
        <Row style={{ marginRight: -12 }}>
          {index > 0 ? <IconButton name="chevron-back" label="Exercício anterior" onPress={() => go(ids[index - 1])} /> : null}
          {index + 1 < ids.length ? <IconButton name="chevron-forward" label="Próximo exercício" onPress={() => go(ids[index + 1])} /> : null}
        </Row>
      </Row>
      <Row style={{ gap: 8, marginTop: 12, marginBottom: 14 }}>
        <Button title="Ajustar treino" icon="list" variant="ghost" small flex onPress={() => { setOpened(undefined); setRemoved(undefined); setPanel('lista'); }} />
        {active ? <Button title="Trocar" icon="swap-horizontal" variant="ghost" small flex onPress={() => setPanel(current)} /> : null}
      </Row>

      {lastDone && resting ? <View style={{ marginBottom: 18 }}>
        <Muted size={14}>Como foi a última série?</Muted>
        <Row accessibilityRole="radiogroup" style={{ gap: 8, marginTop: 8 }}>
          {EFFORT.map(([value, label]) => {
            const on = lastDone.effort === value;
            return <Pressable key={value} accessibilityRole="radio" aria-checked={on}
              onPress={() => save({ sets: session.sets.map(r => r === lastDone ? { ...r, effort: on ? undefined : value } : r) })}
              style={{ flex: 1, minHeight: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.text : colors.surface2 }}>
              <Txt weight="medium" color={on ? colors.onLight : colors.text}>{label}</Txt>
            </Pressable>;
          })}
        </Row>
      </View> : null}

      <Row aria-hidden style={{ paddingHorizontal: 12, marginBottom: 4 }}><Muted size={13} style={{ width: 44 }}>Série</Muted><Muted size={13} style={{ flex: 1 }}>Carga</Muted><Muted size={13} style={{ flex: 1 }}>{info?.unit === 's' ? 'Segundos' : info?.unit === 'min' ? 'Minutos' : 'Repetições'}</Muted><View style={{ width: 44 }} /></Row>
      {rows.map((r, i) => { const on = r === active; const ink = r.done ? colors.textMuted : colors.text; return (
        <Row key={r.setIndex} style={{ minHeight: 60, paddingHorizontal: 12, borderRadius: radius.md, backgroundColor: on ? colors.surface2 : 'transparent' }}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Editar série ${i + 1}: ${load(r.weightKg)}, ${amount(name, r.reps, true)}`} style={{ flex: 1, minHeight: 60, justifyContent: 'center' }} onPress={() => {
            setEditing(r); setWeight(String(r.weightKg).replace('.', ',')); setReps(String(r.reps));
          }}>
            <Row><Txt weight="bold" num color={ink} style={{ width: 44 }}>{i + 1}</Txt>
              <Txt size={r.weightKg ? 21 : 15} weight="bold" num color={ink} style={{ flex: 1 }}>{r.weightKg ? r.weightKg.toLocaleString('pt-BR') : 'Corpo'}{r.weightKg ? <Muted size={13}> kg</Muted> : null}</Txt>
              <Txt size={21} weight="bold" num color={ink} style={{ flex: 1 }}>{r.reps}</Txt></Row>
            {on && last?.[i] ? <Muted size={12} num style={{ marginLeft: 44 }}>Última vez: {last[i].weightKg ? `${load(last[i].weightKg)} × ` : ''}{amount(name, last[i].reps, !!last[i].weightKg)}</Muted> : null}
          </Pressable>
          <Pressable accessibilityRole="checkbox" aria-checked={r.done} accessibilityLabel={'Marcar série ' + (i + 1)}
            style={{ width: 48, height: 48, marginRight: -8, alignItems: 'center', justifyContent: 'center' }} onPress={() => complete(r)}>
            <View style={{ width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center', borderWidth: r.done ? 0 : 1.5, borderColor: colors.textDim, backgroundColor: r.done ? colors.accent : 'transparent' }}>{r.done ? <Icon name="checkmark" size={19} color={colors.onPrimary} /> : null}</View>
          </Pressable>
        </Row>
      ); })}
      <Row style={{ gap: 8, marginTop: 12 }}>
        <Button title="Mais uma série" icon="add" variant="outline" plain small onPress={add} />
      </Row>
      <Gap h={10} />
      {tip && !applied ? <Card style={{ marginBottom: 14 }}>
        <Row style={{ gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Txt weight="semibold" num>Sugestão: {tip.weightKg ? `${load(tip.weightKg)} × ` : ''}{amount(name, tip.reps, !!tip.weightKg)}</Txt>
            <Muted size={14}>{tip.reason}</Muted>
          </View>
          <Button title="Usar" variant="outline" small onPress={() => save({ current, sets: session.sets.map(r => r.exerciseId === current && !r.done ? { ...r, weightKg: tip.weightKg, reps: tip.reps } : r) })} />
        </Row>
      </Card> : null}

      {heat.length ? <Card style={{ marginBottom: 14 }}><Row style={{ gap: 12 }}><Icon name="flame-outline" size={22} />
        <View style={{ flex: 1 }}><Txt weight="semibold">Aqueça antes</Txt><Muted size={14} num>{heat.map(h => `${load(h.weightKg)} × ${h.reps}`).join('  ·  ')}</Muted></View></Row></Card> : null}
      {plates ? <Row style={{ gap: 6, flexWrap: 'wrap', marginBottom: 10 }}><Muted size={14}>{plates.onlyBar ? 'Só a barra de 20 kg' : 'Cada lado da barra de 20 kg:'}</Muted>
        {plates.plates.map((p, i) => <View key={i} style={{ minWidth: 34, height: 30, borderRadius: 15, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: colors.text }}><Txt size={13} weight="bold" num>{p.toLocaleString('pt-BR')}</Txt></View>)}</Row> : null}
      {next && <Row style={{ gap: 14, marginTop: 16, backgroundColor: colors.surface, borderRadius: radius.lg, padding: 10 }}>
        <ExerciseThumb name={next.name} />
        <View style={{ flex: 1 }}><Muted size={14} num>A seguir · {session.sets.filter(r => r.exerciseId === next.exerciseId && !r.done).length} × {amount(next.name, next.reps, true)}</Muted><Txt weight="semibold" numberOfLines={1}>{next.name}</Txt></View>
        <IconButton name="play-skip-forward" label="Ir para o próximo exercício" onPress={() => go(next.exerciseId)} />
      </Row>}
      <Gap />
      {info ? <Button title="Como fazer este exercício" icon="information-circle-outline" variant="outline" onPress={() => router.push(`/treino/exercicio/${info.key}`)} /> : null}
      {tops.length > 1 && Math.max(...tops) > 0 && <Card style={{ marginTop: 14 }}>
        <Txt weight="semibold">Maior carga por treino</Txt>
        <BarChart bars={tops.map((v, i) => ({ label: i === tops.length - 1 ? 'Último' : `${tops.length - i}º atrás`, value: v, top: `${fmt1(v)} kg` }))} height={150} />
      </Card>}
      <Sheet visible={panel !== null} onClose={() => setPanel(null)}>
        {panel === 'lista' ? <>
          <Txt weight="bold" size={25} accessibilityRole="header">Ajustar treino</Txt>
          <Muted size={14}>Só hoje. Sua ficha não muda.</Muted>
          <ScrollView style={{ flexShrink: 1, marginTop: 10 }}>
            {blocks.map((block, b) => block.map((x, k) => {
              const own = session.sets.filter(r => r.exerciseId === x); const made = own.filter(r => r.done).length; const over = made === own.length; const on = opened === x;
              return <View key={x} style={{ borderTopWidth: b || k ? 1 : 0, borderColor: colors.border }}>
                <Row style={{ minHeight: 68 }}>
                  <Pressable accessibilityRole="button" aria-expanded={on} accessibilityLabel={`Opções de ${own[0].name}`} onPress={() => setOpened(on ? undefined : x)} style={{ flex: 1, minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <ExerciseThumb name={own[0].name} size={46} />
                    <View style={{ flex: 1 }}><Txt weight="semibold" numberOfLines={2} color={over ? colors.textMuted : colors.text}>{own[0].name}</Txt>
                      <Muted size={13} num>{x === current ? <Txt size={13} color={colors.accentSoft}>Agora · </Txt> : null}{over ? 'Feito' : `${made} de ${own.length} séries`}{block.length > 1 ? ' · combinado' : ''}</Muted></View>
                  </Pressable>
                  {/* Combinados sobem e descem juntos: um par de setas por bloco. */}
                  {k ? null : ([[-1, 'arrow-up', 'Subir', b > 0], [1, 'arrow-down', 'Descer', b < blocks.length - 1]] as const).map(([to, icon, label, can]) =>
                    <Pressable key={label} disabled={!can} aria-disabled={!can} accessibilityRole="button" accessibilityLabel={`${label} ${own[0].name}`} onPress={() => reorder(x, to)} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, marginLeft: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface3, opacity: !can ? 0.35 : pressed ? 0.7 : 1 })}><Icon name={icon} size={20} /></Pressable>)}
                </Row>
                {on ? <Row style={{ gap: 8, flexWrap: 'wrap', paddingBottom: 14 }}>
                  {x === current ? null : <Button title={over ? 'Abrir' : 'Fazer agora'} variant="light" small onPress={() => { go(x); setPanel(null); }} />}
                  {over ? null : <Button title="Trocar" variant="ghost" small onPress={() => setPanel(x)} />}
                  {over || b === blocks.length - 1 ? null : <Button title="Deixar para o fim" variant="ghost" small onPress={() => { reorder(x, 'fim'); setOpened(undefined); }} />}
                  {over || own.length === session.sets.length ? null : <Button title={made ? 'Tirar o que falta' : 'Tirar'} variant="ghost" small onPress={() => { take(x); setOpened(undefined); }} />}
                </Row> : null}
              </View>;
            }))}
          </ScrollView>
          {removed ? <Row accessibilityLiveRegion="polite" style={{ gap: 12, minHeight: 52 }}><Muted style={{ flex: 1 }}>{removed.rows[0].name} saiu do treino de hoje.</Muted>
            <Button title="Desfazer" variant="outline" small onPress={() => { save({ sets: restoreExercise(session.sets, removed.rows, removed.order) }); setRemoved(undefined); }} /></Row> : null}
          <Row style={{ gap: 10, marginTop: 12 }}><Button title="Adicionar" icon="add" variant="ghost" flex onPress={() => setPanel('novo')} /><Button title="Pronto" onPress={() => setPanel(null)} /></Row>
        </> : panel ? <>
          <Row style={{ gap: 4 }}><View style={{ marginLeft: -12 }}><IconButton name="chevron-back" label="Voltar para a lista do treino" onPress={() => setPanel('lista')} /></View>
            <Txt weight="bold" size={22} accessibilityRole="header" style={{ flex: 1 }}>{swapping ? `Trocar ${swapping}` : 'Adicionar exercício'}</Txt></Row>
          <Muted size={14}>{swapping ? 'Só hoje. As séries já feitas continuam no registro.' : 'Entra logo depois do exercício atual. Só hoje.'}</Muted><Gap />
          {swapInfo ? <Row style={{ gap: 8, marginBottom: 14, alignItems: 'flex-start' }}>{trocas(toMove(swapInfo), MOVES).map(k => { const e = exerciseByKey(k)!; return <Pressable key={k} accessibilityRole="button" accessibilityLabel={`Trocar por ${e.name}`} style={{ flex: 1, alignItems: 'center', gap: 6 }} onPress={() => pick(e)}><ExerciseThumb name={e.name} /><Txt size={12} center numberOfLines={2}>{e.name}</Txt></Pressable>; })}</Row> : null}
          <ExerciseLibrary key={panel} onAdd={pick} muscle={swapInfo?.muscle} />
        </> : null}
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
        <Button title="Concluir treino" disabled={!done} onPress={finish} /><Gap />
        <Button title="Continuar treinando" variant="outline" onPress={() => setFinishing(false)} />
      </Sheet>
    </Screen>
  );
}
