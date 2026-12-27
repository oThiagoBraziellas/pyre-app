import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { hm, WEEK_SHORT, weekdayOf } from '@/state/time';
import { Muted, Row, Txt } from './components';
import { cut } from './cut';
import { useCount } from './motion';
import { colors, font } from './theme';

/** Peso, carga e medidas: um ponto por registro, sem linha inventando o que houve no meio. */
export function DotChart({ values, height = 150, startLabel, endLabel, yLabels, trend }: {
  values: number[]; /** média suavizada, com um valor por ponto */ trend?: number[]; height?: number; startLabel?: string; endLabel?: string; yLabels?: string[];
}) {
  const [w, setW] = useState(300);
  const pad = { l: yLabels ? 44 : 8, r: 10, t: 30, b: 12 };
  const description = [startLabel, endLabel, values.length ? values.join(', ') : 'Sem registros'].filter(Boolean).join(' · ');
  const min = Math.min(...values, ...(trend ?? [])); const span = Math.max(...values, ...(trend ?? [])) - min;
  const at = (v: number, i: number) => [pad.l + (values.length > 1 ? (i * (w - pad.l - pad.r)) / (values.length - 1) : 0), pad.t + (span ? 1 - (v - min) / span : 0.5) * (height - pad.t - pad.b)];
  const pts = values.map(at); const last = pts[pts.length - 1];
  if (!last) return null;
  const r = Math.max(2, Math.min(4.5, (w / values.length) * 0.22));
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={description} onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }}>
      <Svg width={w} height={height}>
        {[0, 1].map((f) => <Line key={f} x1={pad.l} x2={w} y1={pad.t + f * (height - pad.t - pad.b)} y2={pad.t + f * (height - pad.t - pad.b)} stroke={colors.border} strokeWidth={1} />)}
        {yLabels?.map((l, i) => (
          <SvgText key={l + i} x={0} y={pad.t + (i / Math.max(1, yLabels.length - 1)) * (height - pad.t - pad.b) + 4} fill={colors.textMuted} fontSize={13} fontFamily={font.regular}>{l}</SvgText>
        ))}
        {trend ? <Path d={trend.map((v, i) => `${i ? 'L' : 'M'}${at(v, i)}`).join(' ')} stroke={colors.textMuted} strokeWidth={2} strokeDasharray="5 5" fill="none" /> : null}
        {pts.slice(0, -1).map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={r} fill={colors.mark} />)}
        <Circle cx={last[0]} cy={last[1]} r={6} fill={colors.accent} stroke={colors.text} strokeWidth={2} />
        {startLabel && pts.length > 1 ? <SvgText x={pts[0][0]} y={pts[0][1] - 12} fill={colors.textMuted} fontSize={14} fontFamily={font.regular}>{startLabel}</SvgText> : null}
        {endLabel ? <SvgText x={w - 2} y={Math.max(16, last[1] - 14)} textAnchor="end" fill={colors.text} fontSize={15} fontFamily={font.semibold}>{endLabel}</SvgText> : null}
      </Svg>
    </View>
  );
}

/** Totais por dia ou semana: barra fina a partir do zero. O período atual é azul; tocar numa barra mostra o valor dela. */
export function BarChart({ bars, goal, height = 180, now = bars.length - 1 }: { bars: { label: string; value: number; top: string }[]; goal?: number; height?: number; /** barra do período atual */ now?: number }) {
  const [w, setW] = useState(300);
  const [picked, setPicked] = useState<number>();
  const description = bars.map((b) => b.label + ' ' + (b.top === '–' ? 'sem registro' : b.top)).join(', ');
  const grow = useCount(1, 700);
  const max = Math.max((goal ?? 0) * 1.1, ...bars.map((b) => b.value), 1);
  const top = 26; const plot = height - top - 26; const slot = w / bars.length; const bw = Math.min(26, slot * 0.46);
  // Sem barra atual, quem ganha o número é a última que tem valor.
  const shown = picked ?? (bars[now]?.value ? now : bars.reduce((k, b, i) => b.value ? i : k, now));
  const gy = top + plot * (1 - (goal ?? 0) / max);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }}>
      <View accessible accessibilityRole="image" accessibilityLabel={description}>
        <Svg width={w} height={height}>
          <Line x1={0} x2={w} y1={top + plot + 0.5} y2={top + plot + 0.5} stroke={colors.borderStrong} strokeWidth={1} />
          {goal ? <Line x1={0} x2={w} y1={gy} y2={gy} stroke={colors.textDim} strokeWidth={1} strokeDasharray="3 5" /> : null}
          {bars.map((b, i) => {
            const h = b.value ? Math.max(3, (b.value / max) * plot) * grow : 0; const cx = (i + 0.5) * slot;
            return <React.Fragment key={b.label + i}>
              {h ? <Path d={`M${cx - bw / 2} ${top + plot}V${top + plot - h + Math.min(4, h)}q0 ${-Math.min(4, h)} 4 ${-Math.min(4, h)}h${bw - 8}q4 0 4 ${Math.min(4, h)}V${top + plot}Z`} fill={i === now ? colors.accent : i === picked ? colors.text : colors.mark} /> : null}
              {i === shown && b.value ? <SvgText x={Math.min(w - 16, Math.max(16, cx))} y={top + plot - h - 8} textAnchor="middle" fill={colors.text} fontSize={14} fontFamily={font.bold}>{b.top}</SvgText> : null}
              <SvgText x={cx} y={height - 6} textAnchor="middle" fill={i === shown ? colors.text : colors.textMuted} fontSize={12} fontFamily={i === shown ? font.semibold : font.regular}>{b.label}</SvgText>
            </React.Fragment>;
          })}
        </Svg>
      </View>
      <View aria-hidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, flexDirection: 'row' }}>
        {bars.map((b, i) => <Pressable key={b.label + i} accessible={false} focusable={false} tabIndex={-1} onPress={() => setPicked(i === picked ? undefined : i)} onHoverIn={() => setPicked(i)} onHoverOut={() => setPicked(undefined)} style={{ flex: 1 }} />)}
      </View>
    </View>
  );
}

/** Sete dias dentro de um cartão. `values` vai de 0 a 1; hoje é azul. */
export function MiniBars({ days, values, today, height = 34 }: { days: string[]; values: number[]; today: string; height?: number }) {
  return <Row aria-hidden style={{ gap: 5 }}>{values.map((v, i) => { const on = days[i] === today; return <View key={days[i]} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
    <View style={{ width: '100%', height, borderRadius: 5, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: colors.surface3 }}><View style={{ height: `${Math.max(0, Math.min(1, v || 0)) * 100}%`, borderRadius: 4, backgroundColor: on ? colors.accent : colors.mark }} /></View>
    <Txt size={11} weight="semibold" color={on ? colors.text : colors.textDim}>{WEEK_SHORT[weekdayOf(days[i])][0]}</Txt>
  </View>; })}</Row>;
}

/** Noites da semana: do deitar ao acordar, na mesma régua de horas. Noite sem horário mostra só a duração. */
export function Nights({ nights }: { nights: { label: string; bed?: number; wake?: number; text: string }[] }) {
  const [w, setW] = useState(0);
  const at = (n: { bed?: number; wake?: number }) => { if (n.bed === undefined || n.wake === undefined) return null; const a = n.bed < 720 ? n.bed + 1440 : n.bed; return [a, a + ((n.wake - n.bed + 1440) % 1440)]; };
  const spans = nights.map(at); const known = spans.filter((s) => !!s);
  const lo = Math.min(...known.map((s) => s[0]), 1380) - 30; const hi = Math.max(...known.map((s) => s[1]), 1860) + 30;
  return <View style={{ gap: 4 }}>{nights.map((n, i) => { const s = spans[i]; const on = i === nights.length - 1; const x = (m: number) => ((m - lo) / (hi - lo)) * w;
    return <Row key={n.label + i} accessible accessibilityLabel={`${n.label}: ${n.text}`} style={{ minHeight: 26, gap: 10 }}>
      <Txt size={13} weight="semibold" color={on ? colors.text : colors.textMuted} style={{ width: 38 }}>{n.label}</Txt>
      <View style={{ flex: 1, height: 10 }} onLayout={i ? undefined : (e) => setW(e.nativeEvent.layout.width)}>{w > 0 ? <Svg width={w} height={10}>
        <Rect x={0} y={4.5} width={w} height={1} fill={colors.border} />
        {s ? <Rect x={x(s[0])} y={0} width={Math.max(4, x(s[1]) - x(s[0]))} height={10} rx={5} fill={on ? colors.accent : colors.mark} /> : null}
      </Svg> : null}</View>
      <Txt size={13} num color={on ? colors.text : colors.textMuted} style={{ width: 58, textAlign: 'right' }}>{n.text}</Txt>
    </Row>; })}</View>;
}

/** A noite na régua: tracejado, o horário combinado; azul, o que aconteceu. */
export function NightRuler({ bed, wake, planBed, planWake }: { bed: number; wake: number; planBed: number; planWake: number }) {
  const [w, setW] = useState(0);
  const span = (b: number, k: number) => { const a = b < 720 ? b + 1440 : b; return [a, a + ((k - b + 1440) % 1440)]; };
  const plan = span(planBed, planWake); const real = span(bed, wake);
  const lo = Math.floor((Math.min(plan[0], real[0]) - 30) / 180) * 180; const hi = Math.ceil((Math.max(plan[1], real[1]) + 30) / 180) * 180;
  const x = (m: number) => ((m - lo) / (hi - lo)) * w; const ticks = Array.from({ length: (hi - lo) / 180 + 1 }, (_, i) => lo + i * 180);
  return <View style={{ marginTop: 16 }}>
    <View aria-hidden style={{ height: 96 }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>{w > 0 ? <Svg width={w} height={96}>
      {ticks.map((t, i) => <React.Fragment key={t}><Line x1={Math.min(w - 0.5, Math.max(0.5, x(t)))} x2={Math.min(w - 0.5, Math.max(0.5, x(t)))} y1={0} y2={74} stroke={colors.border} />
        <SvgText x={x(t)} y={92} fill={colors.textDim} fontSize={12} fontFamily={font.semibold} textAnchor={!i ? 'start' : i === ticks.length - 1 ? 'end' : 'middle'}>{`${(t / 60) % 24}h`}</SvgText></React.Fragment>)}
      <Rect x={x(plan[0])} y={10} width={Math.max(8, x(plan[1]) - x(plan[0]))} height={18} rx={6} fill="none" stroke={colors.textDim} strokeDasharray="4 4" />
      <Path d={cut(x(real[0]), 38, Math.max(8, x(real[1]) - x(real[0])), 26)} fill={colors.accent} />
    </Svg> : null}</View>
    <Row style={{ flexWrap: 'wrap', columnGap: 16, justifyContent: 'space-between', marginTop: 6 }}>{([['Combinado', planBed, planWake], ['Foi', bed, wake]] as const).map(([l, a, b]) => <Muted key={l} size={14} num>{l}: <Txt size={14} weight="semibold">{hm(a)} às {hm(b)}</Txt></Muted>)}</Row>
  </View>;
}
