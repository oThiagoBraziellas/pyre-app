import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Icon, Muted, Row, Txt, type IconName } from './components';
import { useTween } from './motion';
import { colors } from './theme';

/** Anel em segmentos (séries do treino) ou contínuo (descanso, foco). `value` vai de 0 a 1. */
export function Ring({ value, segments = 1, size = 240, stroke = 10, color = colors.accent, children }: {
  value: number; segments?: number; size?: number; stroke?: number; color?: string; children?: React.ReactNode;
}) {
  const target = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
  const tween = useTween(target, 500);
  const [shown, setShown] = useState(target);
  useEffect(() => { const l = tween.addListener((e) => setShown(e.value)); return () => tween.removeListener(l); }, [tween]);
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  const gap = segments > 1 ? Math.min(stroke * 1.9, (length / segments) * 0.4) : 0;
  const piece = length / segments - gap;
  const filled = shown * segments;
  const arc = (i: number, part: number, paint: string, key: string) => part > 0.001 && (
    <Circle key={key + i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={paint} strokeWidth={stroke} strokeLinecap="round"
      strokeDasharray={`${piece * part} ${length}`} strokeDashoffset={-(i * (piece + gap) + gap / 2)} />
  );
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        {Array.from({ length: segments }, (_, i) => arc(i, 1, colors.surface3, 'f'))}
        {Array.from({ length: segments }, (_, i) => arc(i, Math.min(1, Math.max(0, filled - i)), color, 'v'))}
      </Svg>
      {children}
    </View>
  );
}

export type RingItem = { icon: IconName; label: string; value: string; note?: string; part: number };
/** Resumo do dia ou da semana: anéis pequenos ligados por uma linha. */
export function RingRow({ items }: { items: RingItem[] }) {
  const size = 54;
  return (
    <Row style={{ alignItems: 'flex-start' }}>
      {items.map((x, i) => (
        <View key={x.label} accessible accessibilityLabel={`${x.label}: ${x.value}${x.note ? `, ${x.note}` : ''}`} style={{ flex: 1, alignItems: 'center' }}>
          {i ? <View style={{ position: 'absolute', top: size / 2 - 1, left: '-50%', right: '50%', marginHorizontal: size / 2, height: 2, backgroundColor: colors.surface3 }} /> : null}
          <View style={{ backgroundColor: colors.bg, borderRadius: size / 2 }}><Ring value={x.part} size={size} stroke={4}><Icon name={x.icon} size={18} color={x.part >= 1 ? colors.accentSoft : colors.text} /></Ring></View>
          <Muted size={12} center style={{ marginTop: 8 }}>{x.label}</Muted>
          <Txt size={16} weight="semibold" num center style={{ marginTop: 2 }}>{x.value}</Txt>
          {x.note ? <Muted size={11} num center>{x.note}</Muted> : null}
        </View>
      ))}
    </Row>
  );
}
