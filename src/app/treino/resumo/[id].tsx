import React from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import type { Session } from '@/state/models';
import { useStore } from '@/state/store';
import { fmtInt, mmss } from '@/state/time';
import { Button, Gap, Muted, Row, Screen, Section, TopBar, Txt } from '@/ui/components';
import { colors } from '@/ui/theme';

const Stat = ({ label, value, note }: { label: string; value: string; note?: string }) => (
  <View style={{ flex: 1, paddingVertical: 14, borderBottomWidth: 1, borderColor: colors.border }}>
    <Muted size={13}>{label}</Muted>
    <Txt size={30} weight="bold" num>{value}</Txt>
    {note ? <Muted size={13} num>{note}</Muted> : null}
  </View>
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
      <TopBar title="Treino concluído" note={`${tpl ? `Treino ${tpl.letter} · ${tpl.title}` : 'Treino'} · ${s.date.split('-').reverse().join('/')}${s.adjusted ? ' · ajustado' : ''}`} />
      {notes ? <><Txt>{notes}</Txt><Gap /></> : null}
      <Row style={{ gap: 20, alignItems: 'stretch' }}>
        <Stat label="Duração" value={mmss(m.durationSec)} />
        <Stat label="Volume" value={`${fmtInt(m.volumeKg)} kg`}
          note={m.volumeDeltaKg ? `${m.volumeDeltaKg > 0 ? '+' : '−'}${fmtInt(Math.abs(m.volumeDeltaKg))} kg que na última` : undefined} />
      </Row>
      <Row style={{ gap: 20, alignItems: 'stretch' }}>
        <Stat label="Séries" value={`${m.setsDone} de ${m.setsPlanned}`} />
        <Stat label="Gasto estimado" value={`~${fmtInt(m.kcalEst)} kcal`} note="Pelo tempo e pelo seu peso" />
      </Row>
      <Section title="Mudanças de carga" />
      {m.highlights.length === 0 ? <Muted>A comparação aparece a partir do segundo treino desta ficha.</Muted> : m.highlights.slice(0, 4).map((h) => (
        <Row key={h.exerciseId} style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.border }}>
          <Txt style={{ flex: 1 }}>{h.name}</Txt>
          <Txt weight="semibold" num color={h.deltaKg > 0 ? colors.text : colors.textMuted}>{h.deltaKg > 0 ? '+' : ''}{h.deltaKg} kg</Txt>
        </Row>
      ))}
    </Screen>
  );
}
