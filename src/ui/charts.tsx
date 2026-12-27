import React, { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { useCount } from './motion';
import { colors, font } from './theme';

// Curva suave (Catmull-Rom → Bézier) sobre grade fina.
export function LineChart({ values, height = 150, startLabel, endLabel, yLabels, trend }: {
  values: number[]; /** média suavizada, com um valor por ponto */ trend?: number[]; height?: number; startLabel?: string; endLabel?: string; yLabels?: string[];
}) {
  const [w, setW] = useState(300);
  const pad = { l: yLabels ? 40 : 8, r: 20, t: 30, b: 12 };
  const description = [startLabel, endLabel, values.length ? values.join(', ') : 'Sem registros'].filter(Boolean).join(' · ');
  if (values.length < 2) values = [values[0] ?? 0, values[0] ?? 0];
  const min = Math.min(...values, ...(trend ?? [])); const max = Math.max(...values, ...(trend ?? []));
  const span = max - min || 1;
  const at = (v: number, i: number) => [pad.l + (i * (w - pad.l - pad.r)) / (values.length - 1), pad.t + (1 - (v - min) / span) * (height - pad.t - pad.b)];
  const pts = values.map(at);
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]; const p1 = pts[i]; const p2 = pts[i + 1]; const p3 = pts[i + 2] ?? p2;
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`;
  }
  const last = pts[pts.length - 1];
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={description} onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }}>
      <Svg width={w} height={height}>
        {[0, 0.5, 1].map((f) => (
          <Line key={f} x1={pad.l} x2={w - pad.r} y1={pad.t + f * (height - pad.t - pad.b)} y2={pad.t + f * (height - pad.t - pad.b)} stroke={colors.border} strokeWidth={1} />
        ))}
        {yLabels?.map((l, i) => (
          <SvgText key={l + i} x={2} y={pad.t + (i / Math.max(1, yLabels.length - 1)) * (height - pad.t - pad.b) + 4} fill={colors.textMuted} fontSize={13} fontFamily={font.regular}>{l}</SvgText>
        ))}
        {trend ? <Path d={trend.map((v, i) => `${i ? 'L' : 'M'}${at(v, i)}`).join(' ')} stroke={colors.textMuted} strokeWidth={2} strokeDasharray="5 5" fill="none" /> : null}
        <Path d={d} stroke={colors.accent} strokeWidth={2.5} strokeLinecap="round" fill="none" />
        <Circle cx={last[0]} cy={last[1]} r={5} fill={colors.accent} />
        {startLabel ? <SvgText x={pts[0][0] + 2} y={pts[0][1] - 10} fill={colors.textMuted} fontSize={14} fontFamily={font.regular}>{startLabel}</SvgText> : null}
        {endLabel ? <SvgText x={last[0]} y={Math.max(16, last[1] - 14)} textAnchor="end" fill={colors.text} fontSize={15} fontFamily={font.semibold}>{endLabel}</SvgText> : null}
      </Svg>
    </View>
  );
}

export function BarChart({ bars, goal, height = 220 }: { bars: { label: string; value: number; top: string }[]; goal?: number; height?: number }) {
  const [w, setW] = useState(300);
  const description = bars.map(b => b.label + ' ' + (b.top === '–' ? 'sem registro' : b.top)).join(', ');
  const grow = useCount(1, 700);
  const max = Math.max((goal ?? 0) * 1.15, ...bars.map((b) => b.value), 1);
  const top = 28; const bottom = 26; const plotH = height - top - bottom;
  const bw = (w / bars.length) * 0.5; const gap = (w / bars.length) * 0.5;
  const gy = top + plotH * (1 - (goal ?? 0) / max);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={description} onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }}>
      <Svg width={w} height={height}>
        {bars.map((b, i) => {
          const h = b.value ? Math.max(4, (b.value / max) * plotH) * grow : 0;
          const x = i * (bw + gap) + gap / 2;
          const ok = b.value >= (goal ?? 0);
          return (
            <React.Fragment key={b.label + i}>
              <Rect x={x} y={top + plotH - h} width={bw} height={h} rx={4} fill={ok ? colors.accent : colors.borderStrong} />
              <SvgText x={x + bw / 2} y={top + plotH - h - 8} textAnchor="middle" fill={colors.text} fontSize={12} fontFamily={font.semibold}>{b.top}</SvgText>
              <SvgText x={x + bw / 2} y={height - 6} textAnchor="middle" fill={colors.textMuted} fontSize={13} fontFamily={font.regular}>{b.label}</SvgText>
            </React.Fragment>
          );
        })}
        {goal ? <Line x1={0} x2={w} y1={gy} y2={gy} stroke={colors.borderStrong} strokeWidth={1} /> : null}
      </Svg>
    </View>
  );
}
