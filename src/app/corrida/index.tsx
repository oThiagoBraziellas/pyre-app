import React, { useEffect, useState } from 'react';
import { Pressable, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { currentPace, paceLabel, runMetrics } from '@/engines/run';
import { activeSec, discardRun, finishRun, pauseRun, noteRun, resumeRun, startRun, useRun } from '@/run/tracker';
import { background } from '@/run/source';
import { useStore } from '@/state/store';
import { mmss } from '@/state/time';
import { Bar, Button, Chip, Field, Gap, Icon, IconButton, Muted, Press, Row, Sheet, Txt } from '@/ui/components';
import { goBack } from '@/ui/nav';
import { RouteMap } from '@/ui/map/RouteMap';
import { SplitBars } from '@/ui/SplitBars';
import { colors, radius } from '@/ui/theme';

const mapSurface: ViewStyle = { backgroundColor: colors.surface, borderColor: colors.borderStrong, borderWidth: 1 };
const panel: ViewStyle = { padding: 20, borderRadius: radius.sheet };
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
  const [noting, setNoting] = useState(false);
  const [dist, setDist] = useState('');
  const [time, setTime] = useState('');
  const [failed, setFailed] = useState(false);
  const dKm = Number(dist.replace(',', '.')); const tMin = Number(time.replace(',', '.'));
  // Entre 1:40 e 30 min por km: fora disso é engano de digitação.
  const okNote = dKm >= 0.1 && dKm <= 200 && tMin > 0 && tMin / dKm >= 1.67 && tMin / dKm <= 30;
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
        <View style={[{ borderRadius: radius.md }, mapSurface]}><IconButton name="chevron-back" label="Voltar" onPress={() => goBack('/treino')} /></View>
      </Row>
      <View style={[{ position: 'absolute', left: 12, right: 12, bottom: insets.bottom + 12 }, wide && { left: undefined, right: 24, bottom: 24, width: 400 }]}>
        {!active ? <View style={[panel, mapSurface]}>
          <Row style={{ gap: 8 }}>
          <View style={{ flex: 1 }}><Txt size={26} weight="semibold">Correr</Txt>
          <Muted>{background ? 'O trajeto continua gravando com a tela bloqueada.' : 'No navegador, mantenha esta aba aberta e a tela ligada.'}</Muted></View></Row>
          <Row style={{ gap: 8, marginTop: 18, flexWrap: 'wrap' }}>
            {GOALS.map((g) => <Chip key={String(g)} label={g ? `${g} km` : 'Livre'} active={goal === g} onPress={() => setGoal(g)} />)}
          </Row>
          {error ? <Txt accessibilityRole="alert" color={colors.danger} style={{ marginTop: 14 }}>{error}</Txt> : null}
          <Gap h={18} />
          <Button title="Começar" icon="play" loading={busy} onPress={() => run(() => startRun(goal))} />
          <Button title="Anotar corrida sem GPS" variant="ghost" style={{ marginTop: 8 }} onPress={() => { setFailed(false); setNoting(true); }} />
        </View> : ending ? <View style={[panel, mapSurface]}>
          <Txt size={24} weight="semibold">{m.distanceM < 50 ? 'Corrida muito curta' : 'Finalizar corrida?'}</Txt>
          <Muted num>{km(m.distanceM)} km em {mmss(sec)}</Muted>
          <Gap h={18} />
          {error ? <Txt accessibilityRole="alert" color={colors.danger} style={{ marginBottom: 12 }}>{error}</Txt> : null}
          {m.distanceM >= 50 ? <><Button title="Salvar corrida" loading={busy} onPress={finish} /><Gap h={10} /></> : null}
          <Button title="Continuar" variant="outline" onPress={() => { setEnding(false); void run(resumeRun); }} /><Gap h={10} />
          <Button title="Descartar" variant="danger" onPress={() => run(async () => { await discardRun(); setEnding(false); goBack('/treino'); })} />
        </View> : <>
          {/* a aba escolhida se funde ao painel, a outra fica solta */}
          <Row accessibilityRole="tablist" style={{ gap: 10, alignItems: 'flex-end' }}>
            {([['resumo', 'Resumo', 'list'], ['ritmo', 'Ritmo', 'stats-chart']] as const).map(([k, label, icon]) => {
              const on = tab === k;
              return <Pressable key={k} accessibilityRole="tab" aria-selected={on} onPress={() => setTab(k)}
                style={[{ flex: 1, height: on ? 54 : 46, marginBottom: on ? 0 : 8, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', borderTopLeftRadius: 24, borderTopRightRadius: 24, borderBottomLeftRadius: on ? 0 : 24, borderBottomRightRadius: on ? 0 : 24 }, mapSurface]}>
                <Icon name={icon} size={18} color={on ? colors.text : colors.textMuted} /><Txt weight="semibold" color={on ? colors.text : colors.textMuted}>{label}</Txt>
              </Pressable>;
            })}
          </Row>
          <View style={[panel, mapSurface, { borderTopLeftRadius: tab === 'resumo' ? 0 : radius.sheet, borderTopRightRadius: tab === 'ritmo' ? 0 : radius.sheet }]}>
            {paused ? <Txt size={14} weight="bold" color={colors.accentSoft}>Pausada</Txt> : weak ? <Txt size={14} weight="bold" color={colors.accentSoft}>GPS fraco</Txt> : null}
          <Row style={{ alignItems: 'baseline', gap: 8, marginBottom: 10 }}>
            <Txt size={76} num>{km(m.distanceM)}</Txt>
            <Muted size={18} num>{active.goalKm ? `de ${active.goalKm} km` : 'km'}</Muted>
          </Row>
          {active.goalKm ? <View style={{ marginBottom: 14 }}><Bar value={m.distanceM / (active.goalKm * 1000)} height={10} color={colors.accent} /></View> : null}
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
              style={{ width: 96, height: 54, borderRadius: radius.pill, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={paused ? 'play' : 'pause'} size={24} color={colors.onLight} />
            </Press>
            <Button title="Finalizar" icon="stop" flex loading={busy} onPress={() => { setEnding(true); void run(pauseRun); }} />
          </Row>
        </>}
      </View>
      <Sheet visible={noting} onClose={() => setNoting(false)}>
        <Txt size={20} weight="semibold" accessibilityRole="header">Anotar corrida de hoje</Txt>
        <Gap h={14} />
        <Muted size={14}>Distância em km</Muted><Field label="Distância em quilômetros" value={dist} onChangeText={setDist} placeholder="Ex.: 5,2" keyboardType="decimal-pad" />
        <Gap h={12} />
        <Muted size={14}>Tempo em minutos</Muted><Field label="Tempo em minutos" value={time} onChangeText={setTime} placeholder="Ex.: 32" keyboardType="decimal-pad" />
        <Muted size={14} num style={{ marginVertical: 12 }}>{okNote ? `Ritmo médio ${paceLabel(Math.round(tMin * 60 / dKm))} /km` : dist && time ? 'Confira a distância e o tempo.' : 'Fica marcada como anotada por você.'}</Muted>
        {failed ? <Txt accessibilityRole="alert" color={colors.danger} style={{ marginBottom: 12 }}>Não deu para salvar neste aparelho. Tente de novo.</Txt> : null}
        <Button title="Salvar corrida" loading={busy} disabled={!okNote} onPress={() => run(async () => { const id = await noteRun(dKm, tMin); if (id) { setNoting(false); router.replace(`/corrida/${id}`); } else setFailed(true); })} />
      </Sheet>
    </View>
  );
}
