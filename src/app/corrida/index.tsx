import React, { useEffect, useState } from 'react';
import { Platform, Pressable, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { currentPace, paceLabel, runMetrics } from '@/engines/run';
import { activeSec, discardRun, finishRun, pauseRun, resumeRun, startRun, useRun } from '@/run/tracker';
import { background } from '@/run/source';
import { useStore } from '@/state/store';
import { longDate, mmss, todayISO } from '@/state/time';
import { Bar, Button, Chip, Gap, Icon, IconButton, Muted, Press, Row, Txt } from '@/ui/components';
import { FigureHero } from '@/ui/figure';
import { goBack } from '@/ui/nav';
import { RouteMap } from '@/ui/map/RouteMap';
import { SplitBars } from '@/ui/SplitBars';
import { colors, radius } from '@/ui/theme';

// Vidro sobre o mapa: desfoque de verdade na web; no celular, só translúcido (o desfoque sobre mapa trava em Android).
const glass = { backgroundColor: Platform.OS === 'web' ? 'rgba(44,44,46,0.62)' : colors.glass, borderColor: 'rgba(255,255,255,0.07)', borderWidth: 1, ...(Platform.OS === 'web' ? { backdropFilter: 'blur(18px)' } : null) } as ViewStyle;
const panel: ViewStyle = { padding: 20, borderRadius: radius.sheet };
const shortDay = (d: string) => longDate(d).replace(/^(\S{3})\S*/, '$1');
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
      <Row style={{ position: 'absolute', top, left: 12, gap: 8 }}>
        <View style={[{ borderRadius: radius.md }, glass]}><IconButton name="chevron-back" label="Voltar" onPress={() => goBack('/treino')} /></View>
        <View style={[{ borderRadius: radius.md, height: 44, paddingHorizontal: 16, justifyContent: 'center' }, glass]}><Txt weight="medium" num>{shortDay(todayISO())} | {new Date(now).toTimeString().slice(0, 5)}</Txt></View>
      </Row>
      <View style={[{ position: 'absolute', left: 12, right: 12, bottom: insets.bottom + 12 }, wide && { left: undefined, right: 24, bottom: 24, width: 400 }]}>
        {!active ? <View style={[panel, glass]}>
          <Row style={{ gap: 8, minHeight: 150 }}>
          <View style={{ flex: 1 }}><Txt size={44} weight="bold">Correr</Txt>
          <Muted>{background ? 'O trajeto continua gravando com a tela bloqueada.' : 'No navegador, mantenha esta aba aberta e a tela ligada.'}</Muted></View>
          <FigureHero move="corrida" size={160} color={colors.run} /></Row>
          <Row style={{ gap: 8, marginTop: 18, flexWrap: 'wrap' }}>
            {GOALS.map((g) => <Chip key={String(g)} label={g ? `${g} km` : 'Livre'} active={goal === g} onPress={() => setGoal(g)} />)}
          </Row>
          {error ? <Txt accessibilityRole="alert" color={colors.danger} style={{ marginTop: 14 }}>{error}</Txt> : null}
          <Gap h={18} />
          <Button title="Começar" variant="run" icon="play" loading={busy} onPress={() => run(() => startRun(goal))} />
        </View> : ending ? <View style={[panel, glass]}>
          <Txt size={24} weight="semibold">{m.distanceM < 50 ? 'Corrida muito curta' : 'Finalizar corrida?'}</Txt>
          <Muted num>{km(m.distanceM)} km em {mmss(sec)}</Muted>
          <Gap h={18} />
          {m.distanceM >= 50 ? <><Button title="Salvar corrida" variant="run" loading={busy} onPress={finish} /><Gap h={10} /></> : null}
          <Button title="Continuar" variant="outline" onPress={() => { setEnding(false); void run(resumeRun); }} /><Gap h={10} />
          <Button title="Descartar" variant="danger" onPress={() => run(async () => { await discardRun(); setEnding(false); goBack('/treino'); })} />
        </View> : <>
          {/* a aba escolhida se funde ao painel, a outra fica solta */}
          <Row accessibilityRole="tablist" style={{ gap: 10, alignItems: 'flex-end' }}>
            {([['resumo', 'Resumo', 'list'], ['ritmo', 'Ritmo', 'stats-chart']] as const).map(([k, label, icon]) => {
              const on = tab === k;
              return <Pressable key={k} accessibilityRole="tab" aria-selected={on} onPress={() => setTab(k)}
                style={[{ flex: 1, height: on ? 54 : 46, marginBottom: on ? 0 : 8, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', borderTopLeftRadius: 24, borderTopRightRadius: 24, borderBottomLeftRadius: on ? 0 : 24, borderBottomRightRadius: on ? 0 : 24 }, glass]}>
                <Icon name={icon} size={18} color={on ? colors.run : colors.textMuted} /><Txt weight="semibold" color={on ? colors.text : colors.textMuted}>{label}</Txt>
              </Pressable>;
            })}
          </Row>
          <View style={[panel, glass, { borderTopLeftRadius: tab === 'resumo' ? 0 : radius.sheet, borderTopRightRadius: tab === 'ritmo' ? 0 : radius.sheet }]}>
            {paused ? <Txt size={14} weight="bold" color={colors.ember}>Pausada</Txt> : weak ? <Txt size={14} weight="bold" color={colors.ember}>GPS fraco</Txt> : null}
          <Row style={{ alignItems: 'baseline', gap: 8, marginBottom: 10 }}>
            <Txt size={76} weight="bold" num>{km(m.distanceM)}</Txt>
            <Muted size={18} num>{active.goalKm ? `de ${active.goalKm} km` : 'km'}</Muted>
          </Row>
          {active.goalKm ? <View style={{ marginBottom: 14 }}><Bar value={m.distanceM / (active.goalKm * 1000)} height={10} color={colors.run} /></View> : null}
          {tab === 'resumo' ? <>
            <Metric label="Tempo" value={mmss(sec)} />
            <Metric label="Ritmo agora" value={paused ? '–' : paceLabel(currentPace(points, now))} unit="/km" />
            <Metric label="Ritmo médio" value={paceLabel(m.paceSec)} unit="/km" />
            <Metric label="Subida" value={String(m.climbM)} unit="m" />
          </> : <SplitBars splits={m.splits} />}
          {error ? <Txt accessibilityRole="alert" color={colors.danger} style={{ marginTop: 10 }}>{error}</Txt> : null}
          </View>
          <Row style={{ gap: 12, marginTop: 12 }}>
            <Press accessibilityRole="button" accessibilityLabel={paused ? 'Retomar corrida' : 'Pausar corrida'} disabled={busy} onPress={() => run(paused ? resumeRun : pauseRun)}
              style={{ width: 96, height: 58, borderRadius: radius.md, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={paused ? 'play' : 'pause'} size={24} color={colors.onPrimary} />
            </Press>
            <Button title="Finalizar" variant="run" icon="stop" flex loading={busy} onPress={() => { setEnding(true); void run(pauseRun); }} />
          </Row>
        </>}
      </View>
    </View>
  );
}
