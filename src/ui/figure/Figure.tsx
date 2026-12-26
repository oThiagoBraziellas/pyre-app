import React, { useContext, useId } from 'react';
import { View, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { useClock } from '../clock';
import { Reduced } from '../motion';
import { colors } from '../theme';
import { MOVES, type MoveKey } from './moves';
import { body, poseAt, type Body, type Limb, type Move, type XY } from './rig';

const seg = (l: Limb) => ({ up: `M${l.from} L${l.mid}`, low: `M${l.mid} L${l.end}` });
const along = (a: XY, b: XY, k: number): XY => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

function LimbShape({ l, w1, w2, dim, hot1, hot2 }: { l: Limb; w1: number; w2: number; dim?: boolean; hot1?: boolean; hot2?: boolean }) {
  const s = seg(l); const rim = dim ? '#4A4B53' : '#A3A5B0'; const fill = dim ? '#25262A' : '#3D3F47';
  const p = (d: string, w: number, c: string, o = 1) => <Path d={d} stroke={c} strokeWidth={w} strokeLinecap="round" fill="none" opacity={o} />;
  return <>
    {p(s.low, w2 + 1.8, rim)}{p(s.up, w1 + 1.8, rim)}{p(s.low, w2, fill)}{p(s.up, w1, fill)}
    {dim ? null : <G transform={`translate(${-w1 * 0.16} ${-w1 * 0.16})`}>{p(`M${along(l.from, l.mid, 0.1)} L${along(l.from, l.mid, 0.9)}`, w1 * 0.34, '#7C7F8B', 0.55)}{p(`M${along(l.mid, l.end, 0.12)} L${along(l.mid, l.end, 0.7)}`, w2 * 0.32, '#7C7F8B', 0.5)}</G>}
    {hot1 ? p(`M${along(l.from, l.mid, 0.22)} L${along(l.from, l.mid, 0.82)}`, w1 * 0.62, colors.accent, dim ? 0.45 : 1) : null}
    {hot2 ? p(`M${along(l.mid, l.end, 0.12)} L${along(l.mid, l.end, 0.62)}`, w2 * 0.66, colors.accent, dim ? 0.45 : 1) : null}
  </>;
}

function Foot({ l, dim, front }: { l: Limb; dim?: boolean; front: boolean }) {
  const [x, y] = l.end; const a = Math.atan2(l.end[1] - l.mid[1], l.end[0] - l.mid[0]) * 57.3 - 90;
  return <G transform={`translate(${x} ${y}) rotate(${front ? a * 0.4 : a}) scale(1.18)`}>
    <Path d={front ? 'M-7 -3 Q0 -9 7 -3 L8 5 Q0 8 -8 5Z' : 'M-6 -4 Q0 -8 5 -4 L13 0 Q17 3 14 6 L-6 6 Q-8 1 -6 -4Z'} fill={dim ? '#7A2A1A' : colors.accent} />
    <Path d={front ? 'M-8 5 Q0 8 8 5' : 'M-6 6 H14'} stroke={dim ? '#8a8a90' : '#fff'} strokeWidth={2.2} strokeLinecap="round" fill="none" />
  </G>;
}

const Plate = ({ x, y, r = 15 }: { x: number; y: number; r?: number }) => <>
  <Circle cx={x} cy={y} r={r} fill="#17171A" stroke="#A9ABB5" strokeWidth={2} /><Circle cx={x} cy={y} r={r * 0.62} fill="none" stroke={colors.accent} strokeWidth={2} /><Circle cx={x} cy={y} r={3} fill="#D9DBE3" />
</>;
const Dumbbell = ({ at: [x, y], v }: { at: XY; v?: boolean }) => <G transform={`translate(${x} ${y}) rotate(${v ? 90 : 0})`}>
  <Line x1={-9} x2={9} y1={0} y2={0} stroke="#D9DBE3" strokeWidth={3} />{[-1, 1].map((s) => <Rect key={s} x={s * 10 - 3.5} y={-7} width={7} height={14} rx={2.5} fill="#17171A" stroke="#A9ABB5" strokeWidth={1.6} />)}
</G>;
const Steel = ({ a, b, w = 3, c = '#74767F' }: { a: XY; b: XY; w?: number; c?: string }) => <Line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={c} strokeWidth={w} strokeLinecap="round" />;

/** Aparelhos atrás do corpo. */
function Behind({ m, b, t }: { m: Move; b: Body; t: number }) {
  const hand = b.arm.end; const foot = b.leg.end;
  return <>{(m.eq ?? []).map((q, i) => {
    if (q === 'rope') { const y = 100 + 86 * Math.cos(t * Math.PI * 2); return <Path key={i} d={`M${b.arm2.end} Q100 ${y * 1.0 + (y - 100) * 0.9} ${b.arm.end}`} stroke={colors.accent} strokeWidth={2.4} fill="none" />; }
    if (typeof q === 'string') return null;
    if (q[0] === 'pad' || q[0] === 'bench') {
      const [, x1, y1, x2, y2] = q; const mx = (x1 + x2) / 2; const my = (y1 + y2) / 2;
      return <React.Fragment key={i}>{q[0] === 'bench' ? <><Steel a={[mx, my]} b={[mx, 182]} w={4} /><Steel a={[mx - 14, 183]} b={[mx + 14, 183]} w={4} /></> : null}
        <Steel a={[x1, y1]} b={[x2, y2]} w={9.5} c="#8C8E99" /><Steel a={[x1, y1]} b={[x2, y2]} w={7.5} c="#4A1216" /></React.Fragment>;
    }
    if (q[0] === 'box') return <Rect key={i} x={q[1]} y={q[2]} width={q[3]} height={q[4]} rx={3} fill="#2B2B30" stroke="#74767F" strokeWidth={1.6} />;
    if (q[0] === 'top') return <React.Fragment key={i}><Steel a={[34, q[1]]} b={[166, q[1]]} w={5} c="#C6C8D1" /><Steel a={[36, q[1]]} b={[36, 183]} /><Steel a={[164, q[1]]} b={[164, 183]} /></React.Fragment>;
    if (q[0] === 'cable' || q[0] === 'lever' || q[0] === 'flever') {
      const to: XY = q[0] === 'flever' ? foot : b.front && q[1] === 100 ? [100, hand[1]] : hand; const at: XY = [q[1], q[2]]; const w = q[0] === 'cable' ? 1.8 : 5;
      const mirror = b.front && Math.abs(q[1] - 100) > 4 && !(m.p[0].a2);
      return <React.Fragment key={i}><Steel a={at} b={to} w={w} c={q[0] === 'cable' ? '#C6C8D1' : '#74767F'} /><Circle cx={at[0]} cy={at[1]} r={5} fill="#17171A" stroke="#A9ABB5" strokeWidth={1.8} />
        {mirror ? <><Steel a={[200 - at[0], at[1]]} b={b.arm2.end} w={w} c={q[0] === 'cable' ? '#C6C8D1' : '#74767F'} /><Circle cx={200 - at[0]} cy={at[1]} r={5} fill="#17171A" stroke="#A9ABB5" strokeWidth={1.8} /></> : null}</React.Fragment>;
    }
    if (q[0] === 'sled') { const f = foot; return <G key={i} transform={`translate(${f[0] + 9} ${f[1] - 5}) rotate(-42)`}><Rect x={0} y={-24} width={7} height={48} rx={3} fill="#2B2B30" stroke="#A9ABB5" strokeWidth={1.8} /></G>; }
    return null;
  })}</>;
}

/** O que está na mão, entre o corpo e o braço da frente. */
function Held({ m, b, t }: { m: Move; b: Body; t: number }) {
  const h = b.arm.end; const h2 = b.arm2.end;
  return <>{(m.eq ?? []).map((q, i) => {
    if (q === 'rod') return b.front ? <Steel key={i} a={[h2[0] - 12, h2[1]]} b={[h[0] + 12, h[1]]} w={4} c="#D9DBE3" /> : <Circle key={i} cx={h[0]} cy={h[1]} r={4} fill="#D9DBE3" />;
    if (q === 'bar') return b.front ? <React.Fragment key={i}><Steel a={[h2[0] - 26, h2[1]]} b={[h[0] + 26, h[1]]} w={3.4} c="#D9DBE3" />{[h2[0] - 22, h[0] + 22].map((x) => <Rect key={x > 100 ? 'd' : 'e'} x={x - 4} y={h[1] - 15} width={8} height={30} rx={3} fill="#17171A" stroke="#A9ABB5" strokeWidth={1.8} />)}</React.Fragment> : <Plate key={i} x={h[0]} y={h[1]} />;
    if (q === 'backbar') { const r = b.lean * Math.PI / 180; return <Plate key={i} x={b.shoulder[0] - 9 * Math.cos(r) + 2 * Math.sin(r)} y={b.shoulder[1] - 9 * Math.sin(r) - 3} />; }
    if (q === 'db' || q === 'dbv') return <React.Fragment key={i}>{b.front ? <Dumbbell at={h2} v={q === 'dbv'} /> : null}<Dumbbell at={h} v={q === 'dbv'} /></React.Fragment>;
    if (q === 'kb') return <G key={i} transform={`translate(${b.front ? (h[0] + h2[0]) / 2 : h[0]} ${h[1] + 13})`}><Path d="M-6 -4 Q-7 -14 0 -14 Q7 -14 6 -4" stroke="#A9ABB5" strokeWidth={3} fill="none" /><Circle r={10} fill="#17171A" stroke="#A9ABB5" strokeWidth={1.8} /><Circle r={4} fill={colors.accent} /></G>;
    if (q === 'disc') return <Plate key={i} x={b.front ? (h[0] + h2[0]) / 2 : h[0]} y={h[1]} r={12} />;
    if (q === 'wheel') return <G key={i} transform={`rotate(${t * 720} ${h[0]} ${h[1]})`}><Plate x={h[0]} y={h[1]} r={11} /></G>;
    if (q[0] === 'roll') { const f = b.leg.end; return <Circle key={i} cx={f[0]} cy={f[1] + (f[1] < 140 ? -10 : -9)} r={6.5} fill="#4A1216" stroke="#A9ABB5" strokeWidth={1.8} />; }
    return null;
  })}</>;
}

// Onde cada músculo acende no tronco, em coordenadas do tronco em pé: [x, y, rx, ry] a partir do ombro.
const SPOT: Record<string, { side: number[]; front: number[] }> = {
  Peito: { side: [6, 9, 5.5, 8], front: [7.5, 9, 6.8, 5.5] }, Costas: { side: [-7, 12, 4.5, 11], front: [11, 17, 3.6, 9] },
  Ombro: { side: [0, 1, 7, 6], front: [17, 3, 6, 6] }, Abdômen: { side: [5, 25, 4.5, 9], front: [3.6, 24, 3, 8] }, Glúteos: { side: [-6, 36, 7, 7], front: [7, 37, 6, 5] },
};

/** Cabeça de pessoa, sem rosto: de frente ou de perfil para a direita. */
const PersonHead = ({ id, front }: { id: string; front: boolean }) => <>
  <Path d="M0 8 V21" stroke="#4A4C55" strokeWidth={11} strokeLinecap="round" />
  <Path d={front ? 'M0 -16 C10 -16 13 -9 12.5 -1 C12 9 6 15 0 15 C-6 15 -12 9 -12.5 -1 C-13 -9 -10 -16 0 -16Z' : 'M-1 -16 C8 -16 12 -10 12 -4 L15 2 L12 4 C12 11 8 15 2 14 C-7 13 -13 7 -13 -2 C-13 -10 -9 -16 -1 -16Z'} fill={`url(#${id}t)`} stroke="#A3A5B0" strokeWidth={1.2} />
  <Path d={front ? 'M-12.5 -3 C-13 -11 -9 -17 0 -17 C9 -17 13 -11 12.5 -3 C9 -9 -9 -9 -12.5 -3Z' : 'M11.500 -7 C10 -14 6 -17 -1 -17 C-10 -17 -14 -10 -13.500 -2 C-13 3 -11 6 -9 8 C-8 2 -6 -4 -3 -7 C2 -9 7 -8 11.500 -7Z'} fill="#17171A" />
</>;

function Drawing({ id, m, t, muscle }: { id: string; m: Move; t: number; muscle?: string }) {
  const b = body(poseAt(m, t), m.v === 'f');
  const hot = (k: string) => muscle === k; const thigh = hot('Quadríceps') || hot('Posterior'); const upper = hot('Bíceps') || hot('Tríceps');
  const f = b.front; const [sx, sy] = b.shoulder;
  const torso = f ? 'M-17 -4 Q0 -10 17 -4 Q22 6 14 22 L12 38 Q0 45 -12 38 L-14 22 Q-22 6 -17 -4Z' : 'M-10 -5 Q0 -10 9 -4 Q15 8 10 20 L10 36 Q2 45 -9 38 Q-13 28 -11 18 Q-14 6 -10 -5Z';
  const spot = muscle ? SPOT[muscle] : undefined; const q = spot && (f ? spot.front : spot.side);
  const arm = (l: Limb, dim?: boolean) => <><LimbShape l={l} w1={15} w2={12.5} dim={dim} hot1={upper} /><Circle cx={l.end[0]} cy={l.end[1]} r={7.8} fill={dim ? '#25262A' : '#4A4C55'} stroke={dim ? '#4A4B53' : '#A3A5B0'} strokeWidth={1.2} /></>;
  const leg = (l: Limb, dim?: boolean) => <><LimbShape l={l} w1={20} w2={15} dim={dim} hot1={thigh} hot2={hot('Panturrilha')} /><Foot l={l} dim={dim} front={f} /></>;
  return <>
    <Ellipse cx={(b.hip[0] + b.leg.end[0]) / 2} cy={188} rx={44} ry={5} fill="#000" opacity={0.5} />
    <Behind m={m} b={b} t={t} />
    {f ? null : arm(b.arm2, true)}
    {leg(b.leg2, !f)}
    {f ? leg(b.leg) : null}
    <G transform={`translate(${b.head[0]} ${b.head[1]}) rotate(${b.headTilt})`}><PersonHead id={id} front={f} /></G>
    <G transform={`translate(${sx} ${sy}) rotate(${b.lean}) scale(${f ? 1.12 : 1.28} 1)`}>
      <Path d={torso} fill={`url(#${id}t)`} stroke="#8C8E99" strokeWidth={1.2} />
      {q ? <>{f ? <Ellipse cx={-q[0]} cy={q[1]} rx={q[2]} ry={q[3]} fill={colors.accent} /> : null}<Ellipse cx={q[0]} cy={q[1]} rx={q[2]} ry={q[3]} fill={colors.accent} /></> : null}
    </G>
    {f ? null : leg(b.leg)}
    <Held m={m} b={b} t={t} />
    {f ? arm(b.arm2) : null}
    {arm(b.arm)}
  </>;
}

/** Pessoa que demonstra o exercício. O mascote não faz este papel: ele é só a cabeça. */
export function Figure({ move, size = 180, live = true, muscle, speed = 1, label, style }: {
  move: MoveKey; size?: number; /** parado em lista, vivo na tela */ live?: boolean; /** músculo que acende */ muscle?: string; speed?: number; label?: string; style?: ViewStyle;
}) {
  const id = useId().replace(/\W/g, ''); const reduced = useContext(Reduced); const s = useClock(live);
  const m: Move = MOVES[move];
  const t = live && !reduced ? (s * 1000 * speed) / (m.ms ?? 2400) : 0.36;
  return <View style={style} accessible={!!label} accessibilityRole={label ? 'image' : undefined} accessibilityLabel={label} aria-hidden={label ? undefined : true}>
    <Svg width={size} height={size} viewBox="-3 -10 206 206">
      <Defs><LinearGradient id={`${id}t`} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#666873" /><Stop offset="1" stopColor="#26272C" /></LinearGradient></Defs>
      <Drawing id={id} m={m} t={t} muscle={muscle} />
    </Svg>
  </View>;
}
