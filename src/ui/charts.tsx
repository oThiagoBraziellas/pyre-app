import React, { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { colors, font } from './theme';

// Curva suave (Catmull-Rom → Bézier) com área em degradê vermelho, como nas telas de projeção.
export function LineChart({ values, height = 150, startLabel, endLabel, yLabels }: {
  values: number[]; height?: number; startLabel?: string; endLabel?: string; yLabels?: string[];
}) {
  const [w, setW] = useState(300);
  const pad = { l: yLabels ? 40 : 8, r: 20, t: 30, b: 12 };
  if (values.length < 2) values = [values[0] ?? 0, values[0] ?? 0];
  const min = Math.min(...values); const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [pad.l + (i * (w - pad.l - pad.r)) / (values.length - 1), pad.t + (1 - (v - min) / span) * (height - pad.t - pad.b)]);
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]; const p1 = pts[i]; const p2 = pts[i + 1]; const p3 = pts[i + 2] ?? p2;
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`;
  }
  const last = pts[pts.length - 1];
  const area = `${d} L${last[0]},${height - pad.b} L${pts[0][0]},${height - pad.b} Z`;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }}>
      <Svg width={w} height={height}>
        <Defs>
          <LinearGradient id="g" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.accent} stopOpacity="0.45" />
            <Stop offset="1" stopColor={colors.accent} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        {[0, 0.5, 1].map((f) => (
          <Line key={f} x1={pad.l} x2={w - pad.r} y1={pad.t + f * (height - pad.t - pad.b)} y2={pad.t + f * (height - pad.t - pad.b)} stroke={colors.border} strokeWidth={1} strokeDasharray={yLabels ? '3,4' : undefined} />
        ))}
        {yLabels?.map((l, i) => (
          <SvgText key={l + i} x={2} y={pad.t + (i / Math.max(1, yLabels.length - 1)) * (height - pad.t - pad.b) + 4} fill={colors.textMuted} fontSize={13} fontFamily={font.regular}>{l}</SvgText>
        ))}
        <Path d={area} fill="url(#g)" />
        <Path d={d} stroke={colors.accent} strokeWidth={3} fill="none" />
        <Circle cx={last[0]} cy={last[1]} r={9} fill={colors.accent} opacity={0.3} />
        <Circle cx={last[0]} cy={last[1]} r={5} fill={colors.accent} />
        {startLabel ? <SvgText x={pts[0][0] + 2} y={pts[0][1] - 10} fill={colors.textMuted} fontSize={14} fontFamily={font.regular}>{startLabel}</SvgText> : null}
        {endLabel ? <SvgText x={last[0]} y={Math.max(16, last[1] - 14)} textAnchor="end" fill={colors.text} fontSize={15} fontFamily={font.bold}>{endLabel}</SvgText> : null}
      </Svg>
    </View>
  );
}

export function BarChart({ bars, goal, height = 220 }: { bars: { label: string; value: number; top: string }[]; goal: number; height?: number }) {
  const [w, setW] = useState(300);
  const max = Math.max(goal * 1.15, ...bars.map((b) => b.value), 1);
  const top = 28; const bottom = 26; const plotH = height - top - bottom;
  const bw = (w / bars.length) * 0.72; const gap = (w / bars.length) * 0.28;
  const gy = top + plotH * (1 - goal / max);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }}>
      <Svg width={w} height={height}>
        {bars.map((b, i) => {
          const h = Math.max(4, (b.value / max) * plotH);
          const x = i * (bw + gap) + gap / 2;
          const ok = b.value >= goal;
          return (
            <React.Fragment key={b.label + i}>
              <Rect x={x} y={top + plotH - h} width={bw} height={h} rx={8} fill={b.value === 0 ? colors.surface3 : ok ? colors.ok : colors.accent} />
              <SvgText x={x + bw / 2} y={top + plotH - h - 8} textAnchor="middle" fill={colors.text} fontSize={12} fontFamily={font.semibold}>{b.top}</SvgText>
              <SvgText x={x + bw / 2} y={height - 6} textAnchor="middle" fill={colors.textMuted} fontSize={13} fontFamily={font.regular}>{b.label}</SvgText>
            </React.Fragment>
          );
        })}
        <Line x1={0} x2={w} y1={gy} y2={gy} stroke={colors.textMuted} strokeDasharray="5,5" strokeWidth={1} />
      </Svg>
    </View>
  );
}

export function Ring({ progress, size = 220, stroke = 14, children }: { progress: number; size?: number; stroke?: number; children?: React.ReactNode }) {
  const r = (size - stroke) / 2; const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, progress));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.surface3} strokeWidth={stroke} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.accent} strokeWidth={stroke} fill="none" strokeDasharray={`${c * p},${c}`} strokeLinecap="round" />
      </Svg>
      {children}
    </View>
  );
}
