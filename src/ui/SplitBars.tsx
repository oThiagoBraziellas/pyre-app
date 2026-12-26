import React, { useId, useState } from 'react';
import { View } from 'react-native';
import Svg, { Defs, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { paceLabel, type Split } from '@/engines/run';
import { Muted } from './components';
import { useCount } from './motion';
import { colors, font } from './theme';

/** Ritmo por quilômetro: barra mais alta = mais rápido. A linha limão é a média. */
export function SplitBars({ splits, height = 210 }: { splits: Split[]; height?: number }) {
  const id = useId().replace(/\W/g, '');
  const [w, setW] = useState(300);
  const grow = useCount(1, 700);
  const rows = splits.slice(-12).map((s) => ({ ...s, pace: s.partial ? s.sec / (s.partial / 1000) : s.sec }));
  if (!rows.length) return <Muted style={{ paddingVertical: 20 }}>O primeiro trecho aparece depois de 50 metros.</Muted>;
  const best = Math.min(...rows.map((r) => r.pace));
  const mean = rows.reduce((a, r) => a + r.sec, 0) / rows.reduce((a, r) => a + (r.partial ? r.partial / 1000 : 1), 0);
  const top = 26; const plot = height - top - 24; const left = 74;
  const y = (pace: number) => top + plot * (1 - Math.max(0.12, (best / pace) ** 1.6 * 0.92));
  const step = (w - left) / Math.max(rows.length, 5); const bw = Math.min(26, step * 0.66);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} accessible accessibilityLabel={`Ritmo por quilômetro. ${rows.map((r) => `${r.partial ? `Últimos ${r.partial} metros` : `Quilômetro ${r.km}`}: ${paceLabel(r.pace)}`).join('. ')}`}>
      <Svg width={w} height={height}>
        <Defs><LinearGradient id={id} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#FF3420" /><Stop offset="1" stopColor="#FFA08F" /></LinearGradient></Defs>
        {rows.map((r, i) => {
          const cx = left + step * (i + 0.5); const h = (top + plot - y(r.pace)) * grow;
          return <React.Fragment key={r.km}>
            <Line x1={cx} x2={cx} y1={top - 8} y2={top + plot} stroke={colors.borderStrong} strokeWidth={1} opacity={0.6} />
            <Rect x={cx - bw / 2} y={top + plot - h} width={bw} height={h} rx={bw / 2} fill={`url(#${id})`} />
            <SvgText x={cx} y={top + plot - h - 7} textAnchor="middle" fill={colors.text} fontSize={12} fontFamily={font.semibold}>{paceLabel(r.pace)}</SvgText>
            <SvgText x={cx} y={height - 5} textAnchor="middle" fill={colors.textMuted} fontSize={12} fontFamily={font.medium}>{r.partial ? `${r.partial} m` : `${r.km}`}</SvgText>
          </React.Fragment>;
        })}
        <Line x1={64} x2={w} y1={y(mean)} y2={y(mean)} stroke={colors.run} strokeWidth={1.5} />
        <Path d={`M8,${y(mean) - 13} H54 L66,${y(mean)} L54,${y(mean) + 13} H8 Q0,${y(mean) + 13} 0,${y(mean) + 5} V${y(mean) - 5} Q0,${y(mean) - 13} 8,${y(mean) - 13} Z`} fill={colors.run} />
        <SvgText x={29} y={y(mean) + 4} textAnchor="middle" fill={colors.onPrimary} fontSize={12} fontFamily={font.semibold}>{paceLabel(mean)}</SvgText>
      </Svg>
    </View>
  );
}
