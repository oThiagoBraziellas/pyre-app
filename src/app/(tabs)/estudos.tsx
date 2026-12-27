import { ContextDay } from '@/ui/ContextDay';
import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { isDue, studyWeek } from '@/engines';
import { getMeta, setMeta } from '@/state/db';
import { alertAt } from '@/state/notify';
import { putWithUndo, useList, useStore } from '@/state/store';
import { fmtInt, hm, mmss, todayISO, WEEK_SHORT, weekdayOf, weekOf } from '@/state/time';
import { BarChart } from '@/ui/charts';
import { Bar, Button, Card, Chip, Field, Gap, Muted, Row, Screen, Section, Sheet, Txt } from '@/ui/components';
import { HubBar } from '@/ui/layout/Hub';
import { Palco } from '@/ui/Palco';
import { Ring } from '@/ui/Ring';
import { PyreHero } from '@/ui/mascot';
import { Reveal } from '@/ui/motion';
import { colors } from '@/ui/theme';

// Livre conta para cima; os outros são foco e pausa em minutos. Nenhum ritmo se provou melhor.
const MODES = [{ label: 'Livre', focus: 0, pause: 0 }, { label: '25 + 5', focus: 25, pause: 5 }, { label: '50 + 10', focus: 50, pause: 10 }];
interface Timer { phase: 'foco' | 'pausa'; startedAt: number; pausedAt: number | null; pausedMs: number }
/** Foco aberto fica no aparelho: fechar o app não perde a contagem. */
const KEEP = 'foco';
const FORGOTTEN = 4 * 3600;
const elapsedOf = (t: Timer, now: number) => Math.max(0, ((t.pausedAt ?? now) - t.startedAt - t.pausedMs) / 1000);
const Awake = () => { useKeepAwake(undefined, { suppressDeactivateWarnings: true }); return null; };

export default function Estudos() {
  const subjects = useList('subjects').sort((a, b) => b.weight - a.weight);
  const cards = useList('cards');
  const sessions = useList('study_sessions');
  const planned = useStore(s=>s.data.blocks[todayISO()]?.blocks.find(b=>b.kind==='estudo' && (b.status==='pendente'||b.status==='em_andamento')));
  const defaultTime = useStore(s=>s.data.profile.me?.studyTimeMin);
  const studyAt = planned?.start ?? defaultTime;
  const put = useStore((s) => s.put);
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [mode, setMode] = useState<number | null>(null);
  const [lockedFocus,setLockedFocus]=useState(0);
  const [timer, setTimer] = useState<Timer | null>(null);
  const [now, setNow] = useState(Date.now);
  const [ready, setReady] = useState(false);
  useEffect(() => { let live = true; getMeta(KEEP).then((raw) => {
    if (!live) return;
    const saved = raw ? JSON.parse(raw) as { timer: Timer; focus: number; subject: string | null } : null;
    if (saved) {
      const forgotten = !saved.focus && !saved.timer.pausedAt && elapsedOf(saved.timer, Date.now()) > FORGOTTEN;
      setLockedFocus(saved.focus); setSubjectId(saved.subject); setNow(Date.now());
      setTimer(forgotten ? { ...saved.timer, pausedAt: Date.now() } : saved.timer);
      if (forgotten) useStore.getState().showToast('O foco ficou aberto por mais de 4 horas. Pausamos para você conferir.');
    }
  }).catch(() => {}).finally(() => { if (live) setReady(true); }); return () => { live = false; }; }, []);
  useEffect(() => { if (ready) void setMeta(KEEP, timer ? JSON.stringify({ timer, focus: lockedFocus, subject: subjectId }) : null).catch(() => {}); }, [ready, timer, lockedFocus, subjectId]);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [weight, setWeight] = useState(3);
  const due = cards.filter((c) => isDue(c, Date.now())).length;
  const active = subjects.find((s) => s.id === subjectId) ?? subjects[0];
  const proposed = planned?.durationMin ?? 0;
  const modes = proposed && !MODES.some(m=>m.focus===proposed) ? [...MODES,{label:proposed+' min',focus:proposed,pause:5}] : MODES;
  const selected = modes[mode ?? -1] ?? modes.find(m=>m.focus===proposed) ?? modes[0];
  const focus = timer ? lockedFocus : selected.focus;
  const pause = focus>=50 ? 10 : 5;
  const length = (timer?.phase === 'pausa' ? pause : focus) * 60;
  const elapsed = timer ? elapsedOf(timer, now) : 0;
  const today = todayISO();
  const week = weekOf(today);
  const weekMin = sessions.filter((s) => week.includes(s.date)).reduce((a, s) => a + s.minutes, 0);
  const weekly = studyWeek(sessions, week);
  const todayMin = sessions.filter((s) => s.date === today).reduce((a, s) => a + s.minutes, 0);

  const log = (min: number) => {
    if (!active || !timer || min <= 0) return;
    // O início identifica a sessão: gravar de novo não conta duas vezes.
    put('study_sessions', { id: `st-${timer.startedAt.toString(36)}`, subjectId: active.id, date: todayISO(new Date(timer.startedAt)), minutes: min });
    const total = sessions.filter((s) => s.subjectId === active.id).reduce((a, s) => a + s.minutes, 0) + min;
    put('subjects', { ...active, progress: Math.min(100, Math.round((total / (active.weight * 300)) * 100)) });
  };
  const running = !!timer && !timer.pausedAt;
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), running ? 1000 : 30000);
    return () => clearInterval(t);
  }, [running]);
  const deadline = timer && running && length ? timer.startedAt + timer.pausedMs + length * 1000 : null;
  const phase = timer?.phase;
  useEffect(() => {
    void alertAt('foco', deadline, phase === 'pausa' ? 'Pausa terminou' : 'Foco concluído', phase === 'pausa' ? 'Quando quiser, comece outra rodada.' : 'Hora de descansar um pouco.');
  }, [deadline, phase]);
  useEffect(() => {
    if (!timer || !running || !length || elapsed < length) return;
    if (timer.phase === 'foco') { log(focus); markFocus(todayMin+focus>=proposed?'feito':'pendente'); setTimer({ phase: 'pausa', startedAt: timer.startedAt + timer.pausedMs + length * 1000, pausedAt: null, pausedMs: 0 }); }
    else setTimer(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsed, length, running]);

  const markFocus = (status:'pendente'|'em_andamento'|'feito') => {
    const day=useStore.getState().data.blocks[today];
    if (!planned || !day) return;
    put('blocks',{...day,blocks:day.blocks.map(b=>b.id===planned.id && b.status!=='feito' && b.status!=='pulado' ? {...b,status} : b)});
  };
  const start = () => {
    markFocus('em_andamento');
    setLockedFocus(selected.focus); const at = Date.now(); setNow(at); setTimer({ phase: 'foco', startedAt: at, pausedAt: null, pausedMs: 0 }); };
  const toggle = () => {
    if (!timer) return;
    const at = Date.now(); setNow(at);
    setTimer(timer.pausedAt ? { ...timer, pausedMs: timer.pausedMs + at - timer.pausedAt, pausedAt: null } : { ...timer, pausedAt: at });
  };
  const conclude = () => {
    const min = timer?.phase === 'foco' ? Math.floor(elapsedOf(timer, Date.now()) / 60) : null;
    setTimer(null);
    if (min === 0) {
      markFocus('pendente');
      return useStore.getState().showToast('Menos de um minuto não entra na conta.');
    }
    if (min) log(min);
    if (min && planned) markFocus(todayMin+min>=proposed?'feito':'pendente');
  };

  return (
    <Screen>
      {running ? <Awake /> : null}
      <HubBar title="Estudos" note={`${fmtInt(weekMin)} min nesta semana`} />
      <ContextDay area="estudos" />
      {due && !timer ? <Palco move="ler" style={{ marginBottom: 12 }} title={due === 1 ? '1 cartão para revisar' : `${due} cartões para revisar`} art={120}
        bottom={<Button title="Revisar cartões" variant="light" style={{ marginTop: 12 }} onPress={() => router.push('/estudos/revisao')} />} /> : null}
      <Reveal><Card style={{ alignItems: 'center', paddingVertical: 28 }}>
        <Ring size={280} stroke={14} value={timer ? (length ? elapsed / length : 1) : 0} color={timer?.phase === 'pausa' ? colors.accentSoft : colors.accent}>
          <PyreHero mood={timer?.phase === 'pausa' ? 'feliz' : 'curioso'} size={110} />
          <Muted numberOfLines={1} style={{ maxWidth: 170, marginTop: 10 }}>{timer?.phase === 'pausa' ? 'Pausa' : active?.name ?? 'Sem matéria'}</Muted>
          <Txt size={54} num accessibilityRole="timer">{mmss(length ? Math.max(0, Math.ceil(length - elapsed)) : elapsed)}</Txt>
          <Muted size={14} num>{todayMin ? `${todayMin} min hoje` : !timer && studyAt !== undefined ? `Planejado às ${hm(studyAt)}` : ''}</Muted>
        </Ring>
        {!timer ? <Row style={{ gap: 8, marginTop: 20, flexWrap: 'wrap' }}>{modes.map((m, i) => <Chip key={m.label} label={m.label} active={m === selected} onPress={() => setMode(i)} />)}</Row> : null}
        <Row style={{ gap: 12, marginTop: 20, alignSelf: 'stretch' }}>
          {!timer ? <Button title={active ? 'Começar foco' : 'Criar matéria'} flex disabled={!ready} onPress={active ? start : () => setAdding(true)} /> : <>
            <Button title={running ? 'Pausar' : 'Retomar'} variant="light" flex onPress={toggle} />
            <Button title={timer.phase === 'pausa' ? 'Encerrar' : 'Concluir'} flex onPress={conclude} />
          </>}
        </Row>
        {timer?.pausedAt && timer.phase === 'foco' ? <Button title="Descartar foco" variant="ghost" small style={{ marginTop: 10 }} onPress={() => { const old = timer; setTimer(null); markFocus('pendente'); useStore.getState().showToast('Foco descartado.', () => setTimer(old)); }} /> : null}
      </Card></Reveal>
      {weekMin ? <><Section title="Esta semana" />
        <Card><BarChart height={170} bars={weekly.days.map((n, i) => ({ label: WEEK_SHORT[weekdayOf(week[i])], value: n, top: n ? String(n) : '–' }))} />
          <Muted size={13} center style={{ marginTop: 6 }}>Minutos de foco por dia</Muted>
          {weekly.subjects.map(({ id, minutes }) => <View key={id} style={{ marginTop: 14, gap: 6 }}>
            <Row style={{ gap: 12 }}><Txt style={{ flex: 1 }} numberOfLines={1}>{subjects.find((s) => s.id === id)?.name ?? 'Matéria excluída'}</Txt><Muted size={14} num>{minutes} min · {Math.round(minutes / weekMin * 100)}%</Muted></Row>
            <Bar value={minutes / weekMin} height={10} /></View>)}</Card></> : null}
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
