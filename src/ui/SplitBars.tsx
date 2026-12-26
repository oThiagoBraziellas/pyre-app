import React from 'react';
import { View } from 'react-native';
import { paceLabel, type Split } from '@/engines/run';
import { Muted, Row, Txt } from './components';
import { colors } from './theme';

/** Ritmo por quilômetro: barra maior = mais rápido. */
export function SplitBars({ splits }: { splits: Split[] }) {
  const rows = splits.map((s) => ({ ...s, pace: s.partial ? s.sec / (s.partial / 1000) : s.sec }));
  if (!rows.length) return <Muted style={{ paddingVertical: 20 }}>O primeiro trecho aparece depois de 50 metros.</Muted>;
  const best = Math.min(...rows.map((r) => r.pace));
  return (
    <View>
      {rows.slice(-12).map((r) => (
        <Row key={r.km} accessible accessibilityLabel={`${r.partial ? `Últimos ${r.partial} metros` : `Quilômetro ${r.km}`}, ritmo ${paceLabel(r.pace)}`} style={{ gap: 12, minHeight: 32 }}>
          <Muted num size={14} style={{ width: 46 }}>{r.partial ? `${r.partial} m` : r.km}</Muted>
          <View style={{ flex: 1 }}><View style={{ height: 14, borderRadius: 7, width: `${Math.max(12, (best / r.pace) * 100)}%`, backgroundColor: colors.heat }} /></View>
          <Txt num weight="semibold" size={14} style={{ width: 46, textAlign: 'right' }}>{paceLabel(r.pace)}</Txt>
        </Row>
      ))}
    </View>
  );
}
