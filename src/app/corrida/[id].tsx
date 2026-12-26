import React from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { paceLabel } from '@/engines/run';
import { useStore } from '@/state/store';
import { longDate, mmss } from '@/state/time';
import { IconButton, Muted, Row, Screen, Section, TopBar, Txt } from '@/ui/components';
import { goBack } from '@/ui/nav';
import { RouteMap } from '@/ui/map/RouteMap';
import { SplitBars } from '@/ui/SplitBars';
import { radius } from '@/ui/theme';
import { km, Metric } from './index';

export default function CorridaResumo() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const run = useStore((s) => s.data.runs[id]);
  const remove = useStore((s) => s.remove);
  const put = useStore((s) => s.put);
  const toast = useStore((s) => s.showToast);
  if (!run) return <Screen><TopBar title="Corrida" onBack={() => goBack('/treino')} /><Muted>Corrida não encontrada.</Muted></Screen>;
  const m = run.metrics;
  return (
    <Screen style={{ width: '100%', maxWidth: 720, alignSelf: 'center' }}>
      <TopBar title="Corrida" note={longDate(run.date)} onBack={() => goBack('/treino')} right={
        <IconButton name="trash-outline" label="Excluir corrida" onPress={() => { remove('runs', id); toast('Corrida excluída.', () => put('runs', run)); goBack('/treino'); }} />} />
      {run.points.length > 1 ? <View style={{ height: 300, borderRadius: radius.lg, overflow: 'hidden' }}><RouteMap points={run.points} /></View> : null}
      <Row style={{ alignItems: 'baseline', gap: 8, marginTop: 20, marginBottom: 8 }}>
        <Txt size={64} weight="bold" num>{km(m.distanceM)}</Txt><Muted size={18} num>{run.goalKm ? `de ${run.goalKm} km` : 'km'}</Muted>
      </Row>
      <Metric label="Tempo em movimento" value={mmss(m.activeSec)} />
      <Metric label="Ritmo médio" value={paceLabel(m.paceSec)} unit="/km" />
      <Metric label="Subida" value={String(m.climbM)} unit="m" />
      <Metric label="Gasto estimado" value={`~${m.kcal}`} unit="kcal" />
      <Section title="Ritmo por quilômetro" />
      <SplitBars splits={m.splits} />
      <Muted size={13} style={{ marginTop: 18 }}>O gasto é uma estimativa pelo seu peso e não entra na conta da comida. O trajeto fica só na sua conta.</Muted>
    </Screen>
  );
}
