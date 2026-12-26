import React, { useContext, useEffect, useState } from 'react';
import { View, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Row, Txt } from './components';
import { Reduced, useCount } from './motion';
import { colors } from './theme';

// Tudo que parece feito à mão sai daqui: risco, círculo, seta, palitos e a ficha de papel.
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

const underline = (w: number) => `M2 7 C${w * 0.3} 3 ${w * 0.7} 2 ${w - 3} 5 C${w * 0.72} 5 ${w * 0.36} 8 ${w * 0.14} 11 C${w * 0.42} 9 ${w * 0.66} 9 ${w * 0.86} 11.5`;
const circle = (w: number, h: number) => `M${w * 0.62} 4 C${w * 0.25} -1 3 ${h * 0.2} 3 ${h * 0.54} C4 ${h * 0.92} ${w * 0.38} ${h - 2} ${w * 0.6} ${h - 4} C${w * 0.95} ${h - 8} ${w - 2} ${h * 0.66} ${w - 3} ${h * 0.42} C${w - 6} ${h * 0.08} ${w * 0.6} 1 ${w * 0.4} 7`;

/** Palavra marcada à caneta: riscada embaixo ou circulada. */
export function Mark({ children, kind = 'risco', color = colors.accent, delay = 350, style }: { children: React.ReactNode; kind?: 'risco' | 'circulo'; color?: string; delay?: number; style?: ViewStyle }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const { w, h } = box;
  return <View onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })} style={style}>
    {children}
    {!w ? null : kind === 'risco'
      ? <Pen d={underline(w)} length={w * 2.7} w={w} h={14} color={color} width={3} delay={delay} style={{ position: 'absolute', left: 0, bottom: -9 }} />
      : <Pen d={circle(w + 30, h + 16)} length={(w + h) * 2.8} w={w + 30} h={h + 16} color={color} width={3} delay={delay} style={{ position: 'absolute', left: -15, top: -8 }} />}
  </View>;
}

/** Pergunta da tela. O trecho entre asteriscos recebe o risco da caneta. */
export function Ask({ children, size = 30, kind }: { children: string; size?: number; kind?: 'risco' | 'circulo' }) {
  return <View accessible accessibilityRole="header" accessibilityLabel={children.replace(/\*/g, '')} style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: size * 0.24 }}>
    {children.split('*').flatMap((part, i) => i % 2
      ? [<Mark key={i} kind={kind}><Txt size={size} weight="bold">{part}</Txt></Mark>]
      : part.trim().split(/\s+/).filter(Boolean).map((word, j) => <Txt key={`${i}-${j}`} size={size} weight="bold">{word}</Txt>))}
  </View>;
}

const ARROWS = {
  cima: { w: 44, h: 54, d: 'M38 51 C16 48 11 30 15 6 M6 17 C10 13 13 10 15 5 C18 10 22 14 27 16' },
  baixo: { w: 44, h: 54, d: 'M36 3 C14 8 10 26 14 48 M4 38 C9 41 12 44 14 49 C17 44 21 40 26 37' },
  esquerda: { w: 58, h: 30, d: 'M55 22 C38 28 20 24 5 13 M8 24 C7 20 6 16 4 12 C9 12 14 11 18 8' },
} as const;
/** Bilhete à caneta com seta. */
export function Note({ children, arrow, color = colors.text, size = 22, delay = 700, style }: { children: React.ReactNode; arrow?: keyof typeof ARROWS; color?: string; size?: number; delay?: number; style?: ViewStyle }) {
  const a = arrow && ARROWS[arrow];
  const text = <Txt size={size} weight="hand" color={color} center style={{ transform: [{ rotate: '-2deg' }], flexShrink: 1 }}>{children}</Txt>;
  const pen = a ? <Pen {...a} length={110} color={color} width={2.2} delay={delay} /> : null;
  return arrow === 'esquerda' ? <Row style={{ gap: 6, ...style }}>{pen}{text}</Row>
    : <View style={{ alignItems: 'center', ...style }}>{arrow === 'cima' ? pen : null}{text}{arrow === 'baixo' ? pen : null}</View>;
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

/** Folha de papel branca: ficha de academia, preenchida com caneta azul. */
export function Paper({ children, tilt = -1.2, holes, style }: { children: React.ReactNode; tilt?: number; holes?: boolean; style?: ViewStyle }) {
  return <View style={{ backgroundColor: colors.text, borderRadius: 5, padding: 18, transform: [{ rotate: `${tilt}deg` }], ...style }}>
    {holes ? <Row aria-hidden style={{ justifyContent: 'center', gap: 90, marginTop: -8, marginBottom: 8 }}>{[0, 1].map((i) => <View key={i} style={{ width: 13, height: 13, borderRadius: 7, backgroundColor: colors.bg }} />)}</Row> : null}
    {children}
  </View>;
}

/** Linha impressa da ficha, com a resposta à mão. */
export function PaperLine({ label, children }: { label: string; children: React.ReactNode }) {
  return <Row style={{ alignItems: 'flex-end', gap: 8, minHeight: 36, borderBottomWidth: 1, borderColor: colors.paperLine }}>
    <Txt size={12} weight="semibold" color={colors.paperText} style={{ paddingBottom: 5 }}>{label}</Txt>
    {typeof children === 'string' ? <Txt size={23} weight="hand" color={colors.accent} style={{ flex: 1 }}>{children}</Txt> : children}
  </Row>;
}
