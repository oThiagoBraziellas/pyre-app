import React from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { colors } from './theme';

/** Anel em segmentos (séries do treino) ou contínuo (descanso, foco). `value` vai de 0 a 1. */
export function Ring({ value, segments = 1, size = 240, stroke = 10, color = colors.accent, children }: {
  value: number; segments?: number; size?: number; stroke?: number; color?: string; children?: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  const gap = segments > 1 ? Math.min(stroke * 1.9, (length / segments) * 0.4) : 0;
  const piece = length / segments - gap;
  const filled = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0)) * segments;
  const arc = (i: number, part: number, stroke_: string) => part > 0.001 && (
    <Circle key={stroke_ + i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={stroke_} strokeWidth={stroke} strokeLinecap="round"
      strokeDasharray={`${piece * part} ${length}`} strokeDashoffset={-(i * (piece + gap) + gap / 2)} />
  );
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        {Array.from({ length: segments }, (_, i) => arc(i, 1, colors.surface3))}
        {Array.from({ length: segments }, (_, i) => arc(i, Math.min(1, Math.max(0, filled - i)), color))}
      </Svg>
      {children}
    </View>
  );
}
