import React from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import type { Session } from '@/state/models';
import { useStore } from '@/state/store';
import { fmtInt, mmss } from '@/state/time';
import { Button, Card, Chip, Gap, Icon, IconName, LogoP, Muted, ProgressTop, Row, Screen, Segments, Txt } from '@/ui/components';
import { colors } from '@/ui/theme';

const Stat = ({ icon, label, value, extra }: { icon: IconName; label: string; value: string; extra?: React.ReactNode }) => (
  <Card style={{ flex: 1, backgroundColor: colors.surface3, padding: 12 }}>
    <Row style={{ gap: 6 }}><Icon name={icon} size={16} color={colors.textMuted} /><Muted size={13} style={{ flex: 1 }}>{label}</Muted></Row>
    <Txt size={20} weight="bold" num style={{ marginTop: 8 }}>{value}</Txt>
    {extra}
  </Card>
);

export default function Resumo() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useStore((st) => st.data.sessions[id]);
  const tpl = useStore((st) => (s ? st.data.templates[s.templateId] : undefined));
  if (!s || !s.metrics) return <Screen><Muted>Sessão não encontrada.</Muted></Screen>;
  const m = s.metrics;
  const notes = (s as Session & { notes?: string }).notes;
  return (
    <Screen footer={<Button title="Concluir e voltar" onPress={() => router.replace('/treino')} />}>
      <Gap h={6} /><ProgressTop value={1} />
      <View style={{ alignItems: 'center', marginTop: 24 }}><LogoP size={30} /></View>
      <Txt size={32} weight="bold" center style={{ marginTop: 20 }}>Sessão concluída</Txt>
      <Muted center size={16}>✓ {tpl ? `Treino ${tpl.letter} — ${tpl.title}` : 'Treino'} · {s.date.split('-').reverse().join('/')}{s.adjusted ? ' · ajustado' : ''}</Muted>
      {notes ? <Txt style={{ marginTop: 10 }}>{notes}</Txt> : null}
      <Gap h={22} />
      <View style={{ gap: 12 }}>
        <Row style={{ gap: 12, alignItems: 'stretch' }}>
          <Stat icon="time-outline" label="Duração total" value={mmss(m.durationSec)} />
          <Stat icon="barbell-outline" label="Volume total" value={`${fmtInt(m.volumeKg)} kg`}
            extra={m.volumeDeltaKg !== null && m.volumeDeltaKg !== 0 ? <View style={{ marginTop: 6, alignSelf: 'flex-start' }}><Chip label={`${m.volumeDeltaKg > 0 ? '▲ +' : '▼ '}${fmtInt(m.volumeDeltaKg)} kg`} tone={m.volumeDeltaKg > 0 ? 'ok' : 'muted'} /></View> : null} />
        </Row>
        <Row style={{ gap: 12, alignItems: 'stretch' }}>
          <Stat icon="list-outline" label="Séries" value={`${m.setsDone} / ${m.setsPlanned}`} />
          <Stat icon="flame-outline" label="Queima estimada" value={`~${fmtInt(m.kcalEst)} kcal`} extra={<Muted size={13}>Estimativa MET {m.met}</Muted>} />
        </Row>
      </View>
      <Gap h={14} />
      <Card>
        <Row style={{ gap: 8 }}><Icon name="trending-up" color={colors.textMuted} /><Txt size={19} weight="bold">Destaques de carga</Txt></Row>
        {m.highlights.length === 0 ? <Muted style={{ marginTop: 10 }}>Sem aumentos de carga registrados para comparação.</Muted> : m.highlights.slice(0, 4).map((h) => (
          <View key={h.exerciseId} style={{ marginTop: 14 }}>
            <Row><Txt style={{ flex: 1 }}>{h.name}</Txt><Txt weight="bold" num color={h.deltaKg > 0 ? colors.accent : colors.textMuted}>{h.deltaKg > 0 ? '↑ +' : '↓ '}{h.deltaKg} kg</Txt></Row>
            <Gap h={8} /><Segments value={Math.min(1, 0.5 + h.deltaKg / 20)} total={7} />
          </View>
        ))}
      </Card>
    </Screen>
  );
}
