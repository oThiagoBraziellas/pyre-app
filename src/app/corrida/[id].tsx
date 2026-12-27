import React from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { paceLabel } from '@/engines/run';
import { useStore } from '@/state/store';
import { longDate, mmss, todayISO } from '@/state/time';
import { Button, IconButton, Muted, Row, Screen, Section, TopBar, Txt } from '@/ui/components';
import { goBack } from '@/ui/nav';
import { RouteMap } from '@/ui/map/RouteMap';
import { SplitBars } from '@/ui/SplitBars';
import { PyreHero } from '@/ui/mascot';
import { Reveal, useCount } from '@/ui/motion';
import { colors, radius } from '@/ui/theme';
import { km, Metric } from './index';

export default function CorridaResumo() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const run = useStore((s) => s.data.runs[id]);
  const remove = useStore((s) => s.remove);
  const put = useStore((s) => s.put);
  const toast = useStore((s) => s.showToast);
  const shown = useCount(run?.metrics.distanceM ?? 0, 1200);
  if (!run) return <Screen><TopBar title="Corrida" onBack={() => goBack('/treino')} /><Muted>Corrida não encontrada.</Muted></Screen>;
  const m = run.metrics;
  return (
    <Screen style={{ width: '100%', maxWidth: 720, alignSelf: 'center' }}>
      <TopBar scene="corrida" title="Corrida" note={run.manual ? `${longDate(run.date)} · anotada por você` : longDate(run.date)} onBack={() => goBack('/treino')} right={
        <IconButton name="trash-outline" label="Excluir corrida" onPress={() => { remove('runs', id); toast('Corrida excluída.', () => put('runs', run)); goBack('/treino'); }} />} />
      {run.points.length > 1 ? <Reveal><View style={{ height: 330, borderRadius: radius.sheet, overflow: 'hidden' }}><RouteMap points={run.points} /></View></Reveal> : null}
      <Row style={{ minHeight: 150, gap: 8, marginTop: 8 }}>
        <View style={{ flex: 1 }}><Txt size={72} num>{km(shown)}</Txt><Muted size={18} num>{run.goalKm ? `de ${run.goalKm} km` : 'km'}</Muted></View>
        <PyreHero mood="feliz" size={140} />
      </Row>
      <Button title="Tempo provável em outras distâncias" variant="ghost" small style={{ marginBottom: 12 }} onPress={() => router.push('/treino/ritmos')} />
      <Metric label="Tempo em movimento" value={mmss(m.activeSec)} />
      <Metric label="Ritmo médio" value={paceLabel(m.paceSec)} unit="/km" />
      {run.manual ? null : <Metric label="Subida" value={String(m.climbM)} unit="m" />}
      <Metric label="Gasto estimado" value={`~${m.kcal}`} unit="kcal" />
      {run.date === todayISO() ? <Button title="Publicar" icon="camera" variant="ghost" style={{ marginTop: 18 }} onPress={() => router.push('/publicar?kind=corrida' as never)} /> : null}
      {run.manual ? null : <><Section title="Ritmo por quilômetro" /><SplitBars splits={m.splits} /></>}
      <Muted size={13} style={{ marginTop: 18 }}>O gasto é uma estimativa pelo seu peso e não entra na conta da alimentação.{run.manual ? '' : ' O trajeto fica só na sua conta.'}</Muted>
    </Screen>
  );
}
