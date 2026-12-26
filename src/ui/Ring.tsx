import React, { useEffect, useId, useState } from 'react';
import { Animated, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Glow } from './Glow';
import { useLoop, useTween } from './motion';
import { colors } from './theme';

/** Anel em segmentos (séries do treino) ou contínuo (descanso, foco). `value` vai de 0 a 1. */
export function Ring({ value, segments = 1, size = 240, stroke = 12, color = colors.accent, to, live, children }: {
  value: number; segments?: number; size?: number; stroke?: number; color?: string; /** cor final do degradê */ to?: string; /** brasa pulsando atrás */ live?: boolean; children?: React.ReactNode;
}) {
  const id = useId().replace(/\W/g, '');
  const pulse = useLoop(1100, !!live);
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
      {live ? <Animated.View pointerEvents="none" style={{ position: 'absolute', left: -size * 0.2, right: -size * 0.2, top: -size * 0.2, bottom: -size * 0.2, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0.95] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.05] }) }] }}><Glow color={color} opacity={0.55} /></Animated.View> : null}
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Defs><LinearGradient id={id} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={color} /><Stop offset="1" stopColor={to ?? color} /></LinearGradient></Defs>
        {Array.from({ length: segments }, (_, i) => arc(i, 1, colors.surface3, 'f'))}
        {Array.from({ length: segments }, (_, i) => arc(i, Math.min(1, Math.max(0, filled - i)), `url(#${id})`, 'v'))}
      </Svg>
      {children}
    </View>
  );
}
