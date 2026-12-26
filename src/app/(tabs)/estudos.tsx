import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { isDue } from '@/engines';
import { alertAt } from '@/state/notify';
import { putWithUndo, useList, useStore } from '@/state/store';
import { fmtInt, hm, mmss, todayISO, weekOf } from '@/state/time';
import { Button, Card, Chip, Field, Gap, Muted, Row, Screen, Section, Sheet, TopBar, Txt } from '@/ui/components';
import { setBlockStatus } from '@/ui/hooks';
import { HubActions } from '@/ui/layout/Hub';
import { Ring } from '@/ui/Ring';
import { PyreHero } from '@/ui/mascot';
import { HotCard } from '@/ui/Fire';
import { Reveal } from '@/ui/motion';
import { colors } from '@/ui/theme';

// Livre conta para cima; os outros são foco e pausa em minutos. Nenhum ritmo se provou melhor.
const MODES = [{ label: 'Livre', focus: 0, pause: 0 }, { label: '25 + 5', focus: 25, pause: 5 }, { label: '50 + 10', focus: 50, pause: 10 }];
interface Timer { phase: 'foco' | 'pausa'; startedAt: number; pausedAt: number | null; pausedMs: number }
const elapsedOf = (t: Timer, now: number) => Math.max(0, ((t.pausedAt ?? now) - t.startedAt - t.pausedMs) / 1000);
const Awake = () => { useKeepAwake(undefined, { suppressDeactivateWarnings: true }); return null; };

export default function Estudos() {
  const subjects = useList('subjects').sort((a, b) => b.weight - a.weight);
  const cards = useList('cards');
  const sessions = useList('study_sessions');
  const studyAt = useStore((s) => s.data.profile.me?.studyTimeMin);
  const put = useStore((s) => s.put);
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [mode, setMode] = useState(0);
  const [timer, setTimer] = useState<Timer | null>(null);
  const [now, setNow] = useState(Date.now);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [weight, setWeight] = useState(3);
  const due = cards.filter((c) => isDue(c, Date.now())).length;
  const active = subjects.find((s) => s.id === subjectId) ?? subjects[0];
  const { focus, pause } = MODES[mode];
  const length = (timer?.phase === 'pausa' ? pause : focus) * 60;
  const elapsed = timer ? elapsedOf(timer, now) : 0;
  const today = todayISO();
  const week = weekOf(today);
  const weekMin = sessions.filter((s) => week.includes(s.date)).reduce((a, s) => a + s.minutes, 0);
  const todayMin = sessions.filter((s) => s.date === today).reduce((a, s) => a + s.minutes, 0);

  const log = (min: number) => {
    if (!active || min <= 0) return;
    put('study_sessions', { id: `st-${Date.now().toString(36)}`, subjectId: active.id, date: todayISO(), minutes: min });
    const total = sessions.filter((s) => s.subjectId === active.id).reduce((a, s) => a + s.minutes, 0) + min;
    put('subjects', { ...active, progress: Math.min(100, Math.round((total / (active.weight * 300)) * 100)) });
  };
  const running = !!timer && !timer.pausedAt;
  useEffect(() => {
    if (!running) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [running]);
  const deadline = timer && running && length ? timer.startedAt + timer.pausedMs + length * 1000 : null;
  const phase = timer?.phase;
  useEffect(() => {
    void alertAt('foco', deadline, phase === 'pausa' ? 'Pausa terminou' : 'Foco concluído', phase === 'pausa' ? 'Quando quiser, comece outra rodada.' : 'Hora de descansar um pouco.');
  }, [deadline, phase]);
  useEffect(() => {
    if (!timer || !running || !length || elapsed < length) return;
    if (timer.phase === 'foco') { log(focus); setTimer({ phase: 'pausa', startedAt: Date.now(), pausedAt: null, pausedMs: 0 }); }
    else setTimer(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsed, length, running]);

  const start = () => { const at = Date.now(); setNow(at); setTimer({ phase: 'foco', startedAt: at, pausedAt: null, pausedMs: 0 }); };
  const toggle = () => {
    if (!timer) return;
    const at = Date.now(); setNow(at);
    setTimer(timer.pausedAt ? { ...timer, pausedMs: timer.pausedMs + at - timer.pausedAt, pausedAt: null } : { ...timer, pausedAt: at });
  };
  const conclude = () => {
    if (timer?.phase === 'foco') log(Math.round(elapsedOf(timer, Date.now()) / 60));
    setTimer(null);
    if (useStore.getState().data.blocks[today]?.blocks.some((b) => b.id === 'study-main')) setBlockStatus(today, 'study-main', 'feito', 'Estudo concluído.');
  };

  return (
    <Screen>
      {running ? <Awake /> : null}
      <TopBar title="Estudos" note={`${fmtInt(weekMin)} min nesta semana`} right={<HubActions />} />
      {due ? <Card style={{ marginBottom: 12 }}>
        <Row style={{ gap: 12 }}>
          <View style={{ flex: 1 }}><Txt size={18} weight="semibold" num>{due === 1 ? '1 cartão para revisar' : `${due} cartões para revisar`}</Txt><Muted size={14}>Cada um volta perto da hora de esquecer</Muted></View>
          <Button title="Revisar" small onPress={() => router.push('/estudos/revisao')} />
        </Row>
      </Card> : null}
      <Reveal><HotCard style={{ alignItems: 'center', paddingVertical: 28 }}>
        <Ring live={running} size={280} stroke={14} to={colors.ember} value={timer ? (length ? elapsed / length : 1) : 0} color={timer?.phase === 'pausa' ? colors.heat : colors.accent}>
          <PyreHero mood={timer?.phase === 'pausa' ? 'feliz' : 'curioso'} size={110} />
          <Muted numberOfLines={1} style={{ maxWidth: 170, marginTop: 10 }}>{timer?.phase === 'pausa' ? 'Pausa' : active?.name ?? 'Sem matéria'}</Muted>
          <Txt size={54} weight="bold" num accessibilityRole="timer">{mmss(length ? Math.ceil(length - elapsed) : elapsed)}</Txt>
          <Muted size={14} num>{todayMin ? `${todayMin} min hoje` : studyAt !== undefined ? `Planejado às ${hm(studyAt)}` : ''}</Muted>
        </Ring>
        {!timer ? <Row style={{ gap: 8, marginTop: 20 }}>{MODES.map((m, i) => <Chip key={m.label} label={m.label} active={i === mode} onPress={() => setMode(i)} />)}</Row> : null}
        <Row style={{ gap: 12, marginTop: 20, alignSelf: 'stretch' }}>
          {!timer ? <Button title={active ? 'Começar' : 'Criar matéria'} flex onPress={active ? start : () => setAdding(true)} /> : <>
            <Button title={running ? 'Pausar' : 'Retomar'} variant="light" flex onPress={toggle} />
            <Button title={timer.phase === 'pausa' ? 'Encerrar' : 'Concluir'} flex onPress={conclude} />
          </>}
        </Row>
      </HotCard></Reveal>
      <Section title="Matérias" right={<Button title="Nova" icon="add" variant="ghost" small onPress={() => setAdding(true)} />} />
      {!subjects.length ? <Muted>Crie uma matéria para contar o tempo e guardar cartões de revisão.</Muted> : null}
      {subjects.map((s) => {
        const on = active?.id === s.id;
        const n = cards.filter((c) => c.subjectId === s.id).length;
        return (
          <Row key={s.id} style={{ gap: 12, minHeight: 64, borderBottomWidth: 1, borderColor: colors.border }}>
            <Pressable style={{ flex: 1, minHeight: 48, justifyContent: 'center' }} disabled={!!timer} onPress={() => setSubjectId(s.id)} accessibilityRole="radio" aria-checked={on} aria-disabled={!!timer}>
              <Txt weight={on ? 'semibold' : 'medium'} color={on ? colors.text : colors.textMuted}>{s.name}</Txt>
              <Muted size={13} num>{sessions.filter((x) => x.subjectId === s.id).reduce((a, x) => a + x.minutes, 0)} min no total · prioridade {s.weight}</Muted>
            </Pressable>
            <Button title={n ? `${n} ${n === 1 ? 'cartão' : 'cartões'}` : 'Criar cartões'} variant="ghost" small onPress={() => router.push(`/estudos/materia/${s.id}`)} />
          </Row>
        );
      })}
      <Sheet visible={adding} onClose={() => setAdding(false)}>
        <Txt size={20} weight="semibold">Nova matéria</Txt>
        <Gap />
        <Field value={name} onChangeText={setName} placeholder="Nome da matéria" autoFocus />
        <Gap />
        <Muted>Prioridade, de 1 a 5</Muted>
        <Row style={{ gap: 8, marginTop: 8 }}>{[1, 2, 3, 4, 5].map((w) => <Chip key={w} label={String(w)} active={weight === w} onPress={() => setWeight(w)} />)}</Row>
        <Gap h={16} />
        <Button title="Criar" disabled={!name.trim()} onPress={() => {
          const id = `sub-${Date.now().toString(36)}`;
          putWithUndo('subjects', { id, name: name.trim(), weight, progress: 0 }, 'Matéria criada.');
          setName(''); setAdding(false); if (!timer) setSubjectId(id);
        }} />
      </Sheet>
    </Screen>
  );
}
