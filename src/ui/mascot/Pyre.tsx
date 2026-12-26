import React, { useId } from 'react';
import { View, type ViewStyle } from 'react-native';
import Svg, { ClipPath, Defs, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { useClock } from '../clock';

export type Mood = 'normal' | 'forca' | 'feliz' | 'sono' | 'curioso' | 'pensando' | 'surpreso' | 'escuta';

// O Pyre é só a cabeça, sem corpo (decisão do Thiago, 26/12/2026). Desenho original: silhueta grafite, três listras vermelhas, olhos claros verticais.
const HEAD = 'M0 -43 C15 -43 16 -38 32 -42 C43 -45 40 -30 43 -20 C53 13 47 44 0 44 C-47 44 -53 13 -43 -20 C-40 -30 -43 -45 -32 -42 C-16 -38 -15 -43 0 -43Z';
const STRIPES = 'M-7 -45 Q-2 -34 0 -15 Q2 -34 7 -45Z M-25 -41 Q-11 -34 -6 -22 Q-9 -38 -16 -43Z M25 -41 Q11 -34 6 -22 Q9 -38 16 -43Z';
const RED = '#E01A24';

const { sin, exp } = Math;
function face(mood: Mood, t: number) {
  const pulse = exp(-(((t % 2.5) - 0.52) ** 2) / 0.046); const blink = exp(-(((t % 3.8) - 2.05) ** 2) / 0.006);
  const f = { x: 0, y: 0, r: 0, h: 16, l: 16, a: 0, b: 0, d: 0, blink, happy: false };
  if (mood === 'forca') Object.assign(f, { a: -0.42, b: 0.42, h: 11, l: 11 });
  if (mood === 'feliz') Object.assign(f, { happy: true, r: 0.07 * sin(t * 4), d: -5 * Math.abs(sin(t * 4)) });
  if (mood === 'sono') Object.assign(f, { h: 2.6, l: 2.6, r: 0.08, d: 2 * sin(t * 1.7) });
  if (mood === 'curioso') Object.assign(f, { r: 0.14 + 0.03 * sin(t * 4), l: 11, x: 4 });
  if (mood === 'pensando') Object.assign(f, { x: 6 * Math.tanh(4 * sin(t * 2)), y: -5, h: 11, l: 11 });
  if (mood === 'surpreso') Object.assign(f, { h: 16 + 8 * pulse, l: 16 + 8 * pulse, d: -6 * pulse });
  if (mood === 'escuta') Object.assign(f, { r: -0.12 + 0.025 * sin(t * 4), x: -3, l: 16 + 3 * sin(t * 4), h: 16 - 3 * sin(t * 4) });
  return f;
}

function Eye({ x, y, len, angle, blink, happy }: { x: number; y: number; len: number; angle: number; blink: number; happy: boolean }) {
  const q = Math.max(0, (len - 5) * (1 - blink) / 2);
  const flat = len < 5 || blink > 0.65;
  const d = happy ? 'M-5 1 Q0 -6 5 1' : flat ? 'M-5 0 H5' : `M0 ${-q} V${q}`;
  return <G transform={`translate(${x} ${y}) rotate(${angle * 57.3})`}>
    <Path d={d} stroke="#fff" strokeWidth={happy || flat ? 7 : 11} strokeLinecap="round" fill="none" opacity={0.16} />
    <Path d={d} stroke="#fff" strokeWidth={happy || flat ? 3.4 : 6.4} strokeLinecap="round" fill="none" />
  </G>;
}

function Head({ id, mood, t }: { id: string; mood: Mood; t: number }) {
  const f = face(mood, t);
  return <G transform={`translate(0 ${f.d}) rotate(${f.r * 57.3})`}>
    <Path d={HEAD} fill={`url(#${id}h)`} />
    <G clipPath={`url(#${id}c)`}><Path d={STRIPES} fill={RED} /></G>
    <Path d={HEAD} fill="none" stroke={`url(#${id}r)`} strokeWidth={1.6} />
    <Eye x={-16 + f.x} y={f.y - 1} len={f.l} angle={f.a} blink={f.blink} happy={f.happy} />
    <Eye x={16 + f.x} y={f.y - 1} len={f.h} angle={f.b} blink={f.blink} happy={f.happy} />
  </G>;
}

const HeadDefs = ({ id }: { id: string }) => <>
  <RadialGradient id={`${id}h`} cx="0.32" cy="0.3" r="0.8"><Stop offset="0" stopColor="#6A6C76" /><Stop offset="0.55" stopColor="#303137" /><Stop offset="1" stopColor="#0E0E11" /></RadialGradient>
  <LinearGradient id={`${id}r`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#D5D8E2" /><Stop offset="0.5" stopColor="#5E5F68" /><Stop offset="1" stopColor="#2A2A2E" /></LinearGradient>
  <ClipPath id={`${id}c`}><Path d={HEAD} /></ClipPath>
</>;

/** Só a cabeça: conversa, topo das telas e avisos. */
export function PyreFace({ size = 64, mood = 'normal', live = true, label, style }: { size?: number; mood?: Mood; live?: boolean; label?: string; style?: ViewStyle }) {
  const id = useId().replace(/\W/g, ''); const t = useClock(live);
  return <View style={style} accessible={!!label} accessibilityRole={label ? 'image' : undefined} accessibilityLabel={label} aria-hidden={label ? undefined : true}>
    <Svg width={size} height={size} viewBox="-54 -54 108 108"><Defs><HeadDefs id={id} /></Defs><Head id={id} mood={mood} t={live ? t : 0.9} /></Svg>
  </View>;
}
