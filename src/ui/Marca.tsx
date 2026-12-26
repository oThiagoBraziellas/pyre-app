import React, { useContext, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, View, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Muted, Txt } from './components';
import { Reduced, useCount } from './motion';
import { colors } from './theme';

// Destaque, contagem e marcação. O traço destes desenhos é o mesmo das figuras.
/** Tremor fixo por posição (-1 a 1): o mesmo traço sai sempre igual. */
const jig = (i: number) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };

/** Vai de 0 a 1 depois de `delay`: a caneta andando no papel. */
export function usePen(delay = 0, duration = 450) {
  const reduced = useContext(Reduced);
  const [go, setGo] = useState(reduced);
  useEffect(() => { const t = setTimeout(() => setGo(true), delay); return () => clearTimeout(t); }, [delay]);
  return useCount(go || reduced ? 1 : 0, duration);
}

/** Um traço que se desenha. `length` é o comprimento aproximado de `d`. */
function Pen({ d, length, w, h, color = colors.text, width = 2.6, delay, style }: { d: string; length: number; w: number; h: number; color?: string; width?: number; delay?: number; style?: ViewStyle }) {
  const p = usePen(delay);
  return <Svg width={w} height={h} pointerEvents="none" aria-hidden style={style}>
    {p > 0 ? <Path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={p < 1 ? [length, length] : undefined} strokeDashoffset={p < 1 ? length * (1 - p) : 0} /> : null}
  </Svg>;
}

/** Palavra em destaque: uma placa azul entra por trás dela. */
export function Mark({ children, color = colors.accent, delay = 180, style }: { children: React.ReactNode; color?: string; delay?: number; style?: ViewStyle }) {
  const reduced = useContext(Reduced);
  const t = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  useEffect(() => {
    if (reduced) { t.setValue(1); return; }
    const a = Animated.timing(t, { toValue: 1, delay, duration: 380, easing: Easing.out(Easing.exp), useNativeDriver: Platform.OS !== 'web' });
    a.start();
    return () => a.stop();
  }, [t, delay, reduced]);
  return <View style={{ paddingHorizontal: 9, marginHorizontal: -2, ...style }}>
    <Animated.View aria-hidden style={{ position: 'absolute', left: 0, right: 0, top: 1, bottom: 1, borderRadius: 5, backgroundColor: color, transformOrigin: 'left', transform: [{ skewX: '-7deg' }, { scaleX: t }] }} />
    {children}
  </View>;
}

/** Título de pergunta, à esquerda. O trecho entre asteriscos ganha a placa. */
export function Ask({ children, size = 36 }: { children: string; size?: number }) {
  return <View accessible accessibilityRole="header" accessibilityLabel={children.replace(/\*/g, '')} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: size * 0.2 }}>
    {children.split('*').flatMap((part, i) => i % 2
      ? [<Mark key={i + part}><Txt size={size} weight="display">{part}</Txt></Mark>]
      : part.trim().split(/\s+/).filter(Boolean).map((word, j) => <Txt key={`${i}-${j}`} size={size} weight="display">{word}</Txt>))}
  </View>;
}

/** Recado curto, com um filete azul do lado. */
export function Note({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={{ flexDirection: 'row', gap: 10, ...style }}><View aria-hidden style={{ width: 3, borderRadius: 2, backgroundColor: colors.accent }} /><Muted size={15} num style={{ flex: 1 }}>{children}</Muted></View>;
}

/** Contagem em palitos: quatro riscos e um atravessado. Os `first` primeiros saem em azul. */
export function Tally({ n, first = 0, width, size = 24, color = colors.text, accent = colors.accent, delay = 200 }: { n: number; first?: number; width: number; size?: number; color?: string; accent?: string; delay?: number }) {
  const p = usePen(delay, Math.min(2600, 300 + n * 14));
  const step = size * 0.27; const group = step * 5.4; const line = size * 1.5;
  const perRow = Math.max(1, Math.floor((width + step) / group));
  const rows = Math.ceil(Math.ceil(n / 5) / perRow);
  const stroke = (i: number) => {
    const g = Math.floor(i / 5); const k = i % 5;
    const x = (g % perRow) * group + step * 0.6; const y = Math.floor(g / perRow) * line + 2;
    const a = jig(i) * size * 0.06; const b = jig(i + 991) * size * 0.07;
    return k < 4 ? `M${x + k * step + a} ${y + 1 + b} L${x + k * step + b} ${y + size - 1 + a}` : `M${x - step * 0.6} ${y + size * 0.78 + a} L${x + step * 3.7} ${y + size * 0.2 + b}`;
  };
  const upTo = (from: number, to: number) => Array.from({ length: Math.max(0, Math.min(to, Math.round(n * p)) - from) }, (_, i) => stroke(from + i)).join('');
  return <View accessible accessibilityRole="image" accessibilityLabel={`${n} riscos`} style={{ width, height: rows * line }}>
    <Svg width={width} height={rows * line}>
      <Path d={upTo(first, n) || 'M0 0'} stroke={color} strokeWidth={size * 0.09} strokeLinecap="round" fill="none" />
      <Path d={upTo(0, first) || 'M0 0'} stroke={accent} strokeWidth={size * 0.12} strokeLinecap="round" fill="none" />
    </Svg>
  </View>;
}

/** X ou certo feito à caneta. */
export function Tick({ kind = 'certo', size = 30, color = colors.accent }: { kind?: 'certo' | 'x'; size?: number; color?: string }) {
  const s = size / 30;
  const d = kind === 'x' ? `M${6 * s} ${5 * s} C${12 * s} ${12 * s} ${18 * s} ${18 * s} ${25 * s} ${26 * s} M${25 * s} ${4 * s} C${18 * s} ${11 * s} ${11 * s} ${19 * s} ${5 * s} ${25 * s}` : `M${4 * s} ${16 * s} C${8 * s} ${19 * s} ${10 * s} ${22 * s} ${12 * s} ${26 * s} C${15 * s} ${17 * s} ${20 * s} ${9 * s} ${27 * s} ${3 * s}`;
  return <Pen d={d} length={62 * s} w={size} h={size} color={color} width={3.4 * s} delay={0} />;
}
