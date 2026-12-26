import React, { useEffect, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { currentPace, paceLabel, runMetrics } from '@/engines/run';
import { activeSec, discardRun, finishRun, pauseRun, resumeRun, startRun, useRun } from '@/run/tracker';
import { background } from '@/run/source';
import { useStore } from '@/state/store';
import { mmss } from '@/state/time';
import { Bar, Button, Chip, Gap, Icon, IconButton, Muted, Row, Txt } from '@/ui/components';
import { goBack } from '@/ui/nav';
import { RouteMap } from '@/ui/map/RouteMap';
import { SplitBars } from '@/ui/SplitBars';
import { colors, radius } from '@/ui/theme';

const GOALS = [null, 3, 5, 10, 21] as const;
export const km = (m: number) => (m / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function Metric({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <Row style={{ minHeight: 46, gap: 12, borderTopWidth: 1, borderColor: colors.border }}>
      <Muted style={{ flex: 1 }}>{label}</Muted>
      <Txt size={18} weight="semibold" num>{value}{unit ? <Muted size={14}> {unit}</Muted> : null}</Txt>
    </Row>
  );
}

export default function Corrida() {
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  const { height, width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { active, points, error, weak } = useRun();
  const kg = useStore((s) => s.data.profile.me?.weightKg ?? 70);
  const [goal, setGoal] = useState<number | null>(null);
  const [tab, setTab] = useState<'resumo' | 'ritmo'>('resumo');
  const [now, setNow] = useState(Date.now);
  const [busy, setBusy] = useState(false);
  const [ending, setEnding] = useState(false);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);

  const run = async (action: () => Promise<unknown>) => { setBusy(true); try { await action(); } finally { setBusy(false); setNow(Date.now()); } };
  const sec = active ? activeSec(active, Math.max(now, active.startedAt)) : 0;
  const m = runMetrics(points, sec, kg);
  const paused = !!active?.pausedAt;
  const wide = width >= 768;
  const top = insets.top + 8;
  const finish = () => run(async () => { const id = await finishRun(); if (id) router.replace(`/corrida/${id}`); });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <RouteMap points={points} follow padding={{ top: top + 52, bottom: wide ? 40 : Math.round(height * 0.52) }} />
      <View style={{ position: 'absolute', top, left: 12, borderRadius: radius.md, backgroundColor: colors.glass }}>
        <IconButton name="chevron-back" label="Voltar" onPress={() => goBack('/treino')} />
      </View>
      <View style={[{ position: 'absolute', left: 12, right: 12, bottom: insets.bottom + 12, padding: 20, borderRadius: radius.sheet, backgroundColor: colors.glass }, wide && { left: undefined, right: 24, bottom: 24, width: 400 }]}>
        {!active ? <>
          <Txt size={34} weight="bold">Correr</Txt>
          <Muted>{background ? 'O trajeto continua gravando com a tela bloqueada.' : 'No navegador, mantenha esta aba aberta e a tela ligada.'}</Muted>
          <Row style={{ gap: 8, marginTop: 18, flexWrap: 'wrap' }}>
            {GOALS.map((g) => <Chip key={String(g)} label={g ? `${g} km` : 'Livre'} active={goal === g} onPress={() => setGoal(g)} />)}
          </Row>
          {error ? <Txt accessibilityRole="alert" color={colors.danger} style={{ marginTop: 14 }}>{error}</Txt> : null}
          <Gap h={18} />
          <Button title="Começar" loading={busy} onPress={() => run(() => startRun(goal))} />
        </> : ending ? <>
          <Txt size={24} weight="semibold">{m.distanceM < 50 ? 'Corrida muito curta' : 'Finalizar corrida?'}</Txt>
          <Muted num>{km(m.distanceM)} km em {mmss(sec)}</Muted>
          <Gap h={18} />
          {m.distanceM >= 50 ? <><Button title="Salvar corrida" loading={busy} onPress={finish} /><Gap h={10} /></> : null}
          <Button title="Continuar" variant="outline" onPress={() => { setEnding(false); void run(resumeRun); }} /><Gap h={10} />
          <Button title="Descartar" variant="danger" onPress={() => run(async () => { await discardRun(); setEnding(false); goBack('/treino'); })} />
        </> : <>
          <Row accessibilityRole="tablist" style={{ gap: 20, marginBottom: 8 }}>
            {([['resumo', 'Resumo'], ['ritmo', 'Ritmo por km']] as const).map(([k, label]) => (
              <Pressable key={k} accessibilityRole="tab" aria-selected={tab === k} onPress={() => setTab(k)} style={{ minHeight: 44, justifyContent: 'center' }}>
                <Txt weight="semibold" color={tab === k ? colors.text : colors.textDim}>{label}</Txt>
              </Pressable>
            ))}
            <View style={{ flex: 1 }} />
            {paused ? <Txt size={14} weight="medium" color={colors.heat}>Pausada</Txt> : weak ? <Txt size={14} color={colors.heat}>GPS fraco</Txt> : null}
          </Row>
          <Row style={{ alignItems: 'baseline', gap: 8, marginBottom: 10 }}>
            <Txt size={64} weight="bold" num>{km(m.distanceM)}</Txt>
            <Muted size={18} num>{active.goalKm ? `de ${active.goalKm} km` : 'km'}</Muted>
          </Row>
          {active.goalKm ? <View style={{ marginBottom: 14 }}><Bar value={m.distanceM / (active.goalKm * 1000)} height={8} /></View> : null}
          {tab === 'resumo' ? <>
            <Metric label="Tempo" value={mmss(sec)} />
            <Metric label="Ritmo agora" value={paused ? '–' : paceLabel(currentPace(points, now))} unit="/km" />
            <Metric label="Ritmo médio" value={paceLabel(m.paceSec)} unit="/km" />
            <Metric label="Subida" value={String(m.climbM)} unit="m" />
          </> : <SplitBars splits={m.splits} />}
          {error ? <Txt accessibilityRole="alert" color={colors.danger} style={{ marginTop: 10 }}>{error}</Txt> : null}
          <Row style={{ gap: 12, marginTop: 16 }}>
            <Pressable accessibilityRole="button" accessibilityLabel={paused ? 'Retomar corrida' : 'Pausar corrida'} disabled={busy} onPress={() => run(paused ? resumeRun : pauseRun)}
              style={{ width: 64, height: 54, borderRadius: radius.md, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={paused ? 'play' : 'pause'} size={24} color={colors.onPrimary} />
            </Pressable>
            <Button title="Finalizar" flex loading={busy} onPress={() => { setEnding(true); void run(pauseRun); }} />
          </Row>
        </>}
      </View>
    </View>
  );
}
