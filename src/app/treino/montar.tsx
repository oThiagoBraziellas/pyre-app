import React, { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { montar, type Gear } from '@/engines';
import { amount, estimateMinutes, exerciseByKey, exerciseByName, MOVES, toPlanExercise } from '@/state/catalog';
import { useList, useStore } from '@/state/store';
import { addDays, todayISO } from '@/state/time';
import { Button, Chip, Gap, ListItem, Muted, Row, Screen, Section, TopBar, Txt } from '@/ui/components';
import { ExerciseThumb } from '@/ui/figure';
import { useNow } from '@/ui/hooks';
import { PyreEmpty } from '@/ui/mascot';
import { goBack } from '@/ui/nav';
import { Reveal } from '@/ui/motion';
import { useTraining } from '@/ui/training';

const GEAR: [Gear, string][] = [['halteres', 'Halteres'], ['elastico', 'Elástico'], ['kettlebell', 'Kettlebell'], ['barra-fixa', 'Barra fixa'], ['banco', 'Banco']];
const FOCUS = {
  todo: ['Corpo todo', ['Quadríceps', 'Peito', 'Costas', 'Posterior', 'Ombro', 'Abdômen']],
  cima: ['Parte de cima', ['Peito', 'Costas', 'Ombro', 'Bíceps', 'Tríceps']],
  baixo: ['Pernas e glúteos', ['Quadríceps', 'Posterior', 'Glúteos', 'Panturrilha']],
  abdomen: ['Abdômen', ['Abdômen']],
  suor: ['Suar muito', ['Cardio', 'Quadríceps', 'Abdômen', 'Peito']],
  soltar: ['Soltar o corpo', ['Mobilidade']],
} as const;
type Focus = keyof typeof FOCUS;

export default function Montar() {
  const { date } = useNow();
  const profile = useStore((s) => s.data.profile.me);
  const put = useStore((s) => s.put);
  const { done, fresh } = useTraining(date);
  const open = useList('sessions').find((s) => s.templateId === 'avulso' && !s.endedAt);
  const [gym, setGym] = useState(profile?.place !== 'casa');
  const [gear, setGear] = useState<Gear[]>([]);
  const [focus, setFocus] = useState<Focus>('todo');
  const [minutes, setMinutes] = useState(30);
  const [seed, setSeed] = useState(0);
  const have = useMemo<Gear[]>(() => (gym ? ['academia'] : gear), [gym, gear]);
  const picks = useMemo(() => {
    const since = addDays(date, -4);
    const recent = done.filter((s) => s.date >= since).flatMap((s) => s.sets.filter((x) => x.done).map((x) => exerciseByName(x.name)?.key ?? ''));
    return montar({ pool: MOVES, gear: have, muscles: [...FOCUS[focus][1]], minutes, hard: profile?.experience === 'avancado', fresh, recent, seed, circuit: focus === 'suor' });
  }, [date, done, fresh, focus, have, minutes, profile?.experience, seed]);
  if (!profile) return null;

  const factor = profile.experience === 'iniciante' ? 0.5 : profile.experience === 'avancado' ? 1.2 : 1;
  const list = picks.map((p) => { const e = toPlanExercise(exerciseByKey(p.key)!, p.sets, factor * (profile.sex === 'F' ? 0.6 : 1)); return { ...e, sets: e.sets.map((s) => ({ ...s, restSec: p.restSec })) }; });
  const title = FOCUS[focus][0];
  const start = () => {
    const at = Date.now();
    // Uma sessão avulsa carrega as próprias séries: não mexe nas fichas nem na rotação.
    put('sessions', { id: `ses-${at.toString(36)}`, templateId: 'avulso', title, date: todayISO(), startedAt: at, endedAt: null, metrics: null, adjusted: false,
      sets: list.flatMap((e) => e.sets.map((s, i) => ({ exerciseId: e.id, name: e.name, weightKg: s.weightKg ?? 0, reps: s.reps, restSec: s.restSec, done: false, setIndex: i }))) });
    router.replace('/treino/sessao/avulso');
  };
  const chips = <T extends string | number>(items: readonly (readonly [T, string])[], on: (v: T) => boolean, press: (v: T) => void) =>
    <Row style={{ gap: 8, flexWrap: 'wrap' }}>{items.map(([v, l]) => <Chip key={v} label={l} active={on(v)} onPress={() => press(v)} />)}</Row>;
  return <Screen footer={open ? <Button title="Continuar o treino aberto" icon="play" onPress={() => router.replace('/treino/sessao/avulso')} />
    : !profile.weightKg ? <Button title="Informar meu peso para começar" onPress={() => router.push('/progresso')} />
    : <Row style={{ gap: 10 }}><Button title="Outro" icon="shuffle" variant="outline" flex disabled={!list.length} onPress={() => setSeed(seed + 1)} /><Button title="Começar" icon="play" flex disabled={!list.length} onPress={start} /></Row>}>
    <TopBar scene="agachamento-livre-peso" title="Treino de agora" note="Montado com o que você tem" onBack={() => goBack('/treino')} />
    <Section title="Onde" />
    {chips([['casa', 'Em casa'], ['academia', 'Academia']], (v) => gym === (v === 'academia'), (v) => setGym(v === 'academia'))}
    {!gym ? <><Section title="O que você tem" />{chips(GEAR, (g) => gear.includes(g), (g) => setGear(gear.includes(g) ? gear.filter((x) => x !== g) : [...gear, g]))}
      {!gear.length ? <Muted size={14} style={{ marginTop: 8 }}>Sem marcar nada, usa só o peso do corpo.</Muted> : null}</> : null}
    <Section title="Foco" />
    {chips((Object.keys(FOCUS) as Focus[]).map((k) => [k, FOCUS[k][0]] as const), (k) => k === focus, setFocus)}
    <Section title="Tempo" />
    {chips([10, 20, 30, 45, 60].map((n) => [n, `${n} min`] as const), (n) => n === minutes, setMinutes)}
    <Section title="Seu treino" right={<Muted size={13} num>{list.length} exercícios · ~{Math.min(minutes, estimateMinutes(list))} min</Muted>} />
    {!list.length ? <PyreEmpty>Com esse foco e tempo não coube nada. Mude um dos dois.</PyreEmpty>
      : list.map((e, i) => <Reveal key={e.name} i={i}><ListItem left={<ExerciseThumb name={e.name} size={56} />} title={e.name} subtitle={`${e.muscle} · ${e.sets.length} × ${amount(e.name, e.sets[0].reps, true)}`} onPress={() => router.push(`/treino/exercicio/${exerciseByName(e.name)!.key}`)} /></Reveal>)}
    <Gap />
    <Txt size={13} style={{ opacity: 0.7 }}>Músculo cansado fica para depois. Suas fichas não mudam.</Txt>
  </Screen>;
}
