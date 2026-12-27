import React, { useEffect, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import Svg, { Circle } from 'react-native-svg';
import { Bar, Card, Icon, Muted, Press, Row, Txt, type IconName } from './components';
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

export interface RingItem { icon: IconName; label: string; value: string; note?: string; part: number; to?: string }

/** Resumo do topo: um anel por meta, ligados por uma linha. */
export function Aneis({ items }: { items: RingItem[] }) {
  const { width, fontScale } = useWindowDimensions();
  if (fontScale > 1.3) return <Card style={{ gap: 4 }}>
    {items.map((x) => <Press key={x.label} {...link(x)} style={{ minHeight: 46, justifyContent: 'center', gap: 6 }}>
      <Row style={{ gap: 8, flexWrap: 'wrap' }}><Icon name={x.icon} size={17} /><Txt weight="medium" style={{ flexGrow: 1 }}>{x.label}</Txt><Txt num weight="semibold">{x.value}</Txt>{x.note ? <Muted num size={12}>{x.note}</Muted> : null}</Row>
      <Bar value={x.part} height={4} />
    </Press>)}
  </Card>;
  const size = Math.min(66, (Math.min(width, 520) - 40) / items.length - 8);
  return <Row style={{ alignItems: 'flex-start', width: '100%', maxWidth: 520 }}>
    {items.map((x, i) => <Press key={x.label} box={{ flex: 1 }} {...link(x)} style={{ alignItems: 'center', gap: 8 }}>
      <Txt size={12} weight="semibold" numberOfLines={1}>{x.label}</Txt>
      <View style={{ alignSelf: 'stretch', alignItems: 'center' }}>
        {i ? <View aria-hidden style={{ position: 'absolute', left: '-50%', right: '50%', marginHorizontal: size / 2, top: size / 2 - 1.5, height: 3, backgroundColor: colors.surface3 }} /> : null}
        <Ring size={size} stroke={5} value={x.part}><Txt num weight="bold" size={x.value.length > 5 ? 12 : 15}>{x.value}</Txt></Ring>
      </View>
      {x.note ? <Muted size={12} num center>{x.note}</Muted> : null}
    </Press>)}
  </Row>;
}
const link = (x: RingItem) => ({ disabled: !x.to, accessibilityRole: x.to ? 'button' as const : undefined, accessibilityLabel: [x.label, x.value, x.note].filter(Boolean).join(', '), onPress: x.to ? () => router.push(x.to as never) : undefined });
