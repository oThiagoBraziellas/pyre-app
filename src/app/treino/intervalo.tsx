import React, { useEffect, useRef, useState } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { intervalAt, intervalTotal, sessionMetrics, type Intervals } from '@/engines';
import { exerciseByKey } from '@/state/catalog';
import { useStore } from '@/state/store';
import { mmss, todayISO } from '@/state/time';
import { Button, Chip, Gap, IconButton, Muted, Row, Screen, Section, TopBar, Txt } from '@/ui/components';
import { Figure, FigureHero } from '@/ui/figure';
import { PyreFace } from '@/ui/mascot';
import { goBack } from '@/ui/nav';
import { Ring } from '@/ui/Ring';
import { colors } from '@/ui/theme';

const MOVES = ['cardio', 'corda', 'joelho-alto', 'escalador', 'prancha'] as const;
const PRESETS: [string, Intervals][] = [['Tabata', { work: 20, rest: 10, rounds: 8 }], ['30 por 30', { work: 30, rest: 30, rounds: 10 }], ['40 por 20', { work: 40, rest: 20, rounds: 10 }]];

function Awake() { useKeepAwake(undefined, { suppressDeactivateWarnings: true }); return null; }

export default function Intervalo() {
  const { width } = useWindowDimensions();
  const [move, setMove] = useState<(typeof MOVES)[number]>('cardio');
  const [p, setP] = useState<Intervals>(PRESETS[0][1]);
  const [start, setStart] = useState<number | null>(null);
  const [pausedAt, setPausedAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now);
  const weight = useStore((s) => s.data.profile.me?.weightKg ?? 70);
  const put = useStore((s) => s.put);
  const e = exerciseByKey(move)!;
  const elapsed = start ? ((pausedAt ?? now) - start) / 1000 : 0;
  const at = intervalAt(p, elapsed);
  useEffect(() => { if (!start || pausedAt) return; const t = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(t); }, [start, pausedAt]);
  const step = `${at.phase}-${at.round}`; const last = useRef(step);
  useEffect(() => { if (last.current === step) return; last.current = step; if (Platform.OS !== 'web') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); }, [step]);

  const finish = () => {
    if (!start) return;
    const rounds = at.phase === 'fim' ? p.rounds : at.phase === 'descanso' ? at.round : at.round - 1;
    if (!rounds) { setStart(null); setPausedAt(null); return; }
    const sec = Math.round(Math.min(elapsed, intervalTotal(p)));
    const sets = Array.from({ length: p.rounds }, (_, i) => ({ exerciseId: move, name: e.name, weightKg: 0, reps: p.work, done: i < rounds, setIndex: i, restSec: p.rest }));
    const id = `ses-${start.toString(36)}`;
    put('sessions', { id, templateId: 'intervalado', title: 'Intervalado', date: todayISO(), startedAt: start, endedAt: Date.now(), sets, adjusted: false, metrics: sessionMetrics(sets, p.rounds, sec, weight, null, {}) });
    router.replace(`/treino/resumo/${id}`);
  };
  const size = Math.min(width - 48, 330);
  if (start) return (
    <Screen footer={<Button title={at.phase === 'fim' ? 'Ver resumo' : 'Encerrar'} variant={at.phase === 'fim' ? 'primary' : 'outline'} onPress={finish} />}>
      <Awake />
      <TopBar title={at.phase === 'fim' ? 'Acabou!' : at.phase === 'forca' ? e.name : 'Respire'} note={`Volta ${at.round} de ${p.rounds}`} />
      <View style={{ alignItems: 'center', paddingVertical: 24 }}>
        <Ring live size={size} stroke={16} value={at.value} color={at.phase === 'descanso' ? colors.ember : colors.accent} to={at.phase === 'descanso' ? colors.accent : colors.ember}>
          {at.phase === 'forca' ? <Figure move={move} live={!pausedAt} size={size * 0.56} /> : <PyreFace mood={at.phase === 'fim' ? 'feliz' : 'pensando'} live={!pausedAt} size={size * 0.44} />}
          <Txt size={64} weight="bold" num accessibilityRole="timer">{mmss(at.left)}</Txt>
        </Ring>
        <Gap h={24} />
        {at.phase !== 'fim' ? <IconButton name={pausedAt ? 'play' : 'pause'} label={pausedAt ? 'Continuar' : 'Pausar'} onPress={() => {
          const t = Date.now(); setNow(t);
          if (pausedAt) { setStart(start + t - pausedAt); setPausedAt(null); } else setPausedAt(t);
        }} /> : null}
      </View>
    </Screen>
  );
  const step5 = (k: keyof Intervals, label: string, by: number, min: number, max: number) => (
    <Row style={{ minHeight: 60, borderBottomWidth: 1, borderColor: colors.border }}><Txt size={16} style={{ flex: 1 }}>{label}</Txt>
      <IconButton name="remove" label={`Menos ${label}`} onPress={() => setP({ ...p, [k]: Math.max(min, p[k] - by) })} />
      <Txt size={20} weight="bold" num center style={{ minWidth: 64 }}>{k === 'rounds' ? p[k] : `${p[k]} s`}</Txt>
      <IconButton name="add" label={`Mais ${label}`} onPress={() => setP({ ...p, [k]: Math.min(max, p[k] + by) })} /></Row>
  );
  return (
    <Screen footer={<Button title={`Começar · ${mmss(intervalTotal(p))}`} icon="play" onPress={() => { const t = Date.now(); setNow(t); setStart(t); }} />}>
      <TopBar title="Intervalado" onBack={() => goBack('/treino')} />
      <FigureHero move={move} size={220} style={{ alignSelf: 'center' }} />
      <Row style={{ gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginTop: 16 }}>{MOVES.map((m) => <Chip key={m} label={exerciseByKey(m)!.name} active={m === move} onPress={() => setMove(m)} />)}</Row>
      <Section title="Tempos" />
      <Row style={{ gap: 8, marginBottom: 8 }}>{PRESETS.map(([l, v]) => <Chip key={l} label={l} active={v.work === p.work && v.rest === p.rest && v.rounds === p.rounds} onPress={() => setP(v)} />)}</Row>
      {step5('work', 'Força', 5, 10, 300)}{step5('rest', 'Descanso', 5, 5, 300)}{step5('rounds', 'Voltas', 1, 2, 40)}
      <Muted size={14} style={{ marginTop: 14 }}>Conta como treino do dia e entra na sua sequência.</Muted>
    </Screen>
  );
}
