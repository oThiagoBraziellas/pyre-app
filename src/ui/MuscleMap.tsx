import React from 'react';
import { View } from 'react-native';
import { Chip } from './components';
import Svg, { Ellipse, G, Path, Rect } from 'react-native-svg';
import { colors } from './theme';

// Mapa muscular frente/costas em formas simples; a região escolhida acende em vermelho.
export const MUSCLES = ['Ombro', 'Peito', 'Bíceps', 'Abdômen', 'Quadríceps', 'Costas', 'Tríceps', 'Glúteos', 'Posterior', 'Panturrilha'] as const;
export type Muscle = (typeof MUSCLES)[number];

type Shape = { m: Muscle; el: (fill: string) => React.ReactNode };
const base = '#2A2A2A';

const front: Shape[] = [
  { m: 'Ombro', el: (f) => <G><Ellipse cx={34} cy={62} rx={14} ry={11} fill={f} /><Ellipse cx={106} cy={62} rx={14} ry={11} fill={f} /></G> },
  { m: 'Peito', el: (f) => <G><Rect x={44} y={58} width={25} height={24} rx={8} fill={f} /><Rect x={71} y={58} width={25} height={24} rx={8} fill={f} /></G> },
  { m: 'Bíceps', el: (f) => <G><Rect x={20} y={75} width={13} height={32} rx={6} fill={f} /><Rect x={107} y={75} width={13} height={32} rx={6} fill={f} /></G> },
  { m: 'Abdômen', el: (f) => <G><Rect x={52} y={86} width={36} height={44} rx={8} fill={f} /></G> },
  { m: 'Quadríceps', el: (f) => <G><Rect x={46} y={142} width={21} height={56} rx={9} fill={f} /><Rect x={73} y={142} width={21} height={56} rx={9} fill={f} /></G> },
];
const back: Shape[] = [
  { m: 'Ombro', el: (f) => <G><Ellipse cx={34} cy={62} rx={14} ry={11} fill={f} /><Ellipse cx={106} cy={62} rx={14} ry={11} fill={f} /></G> },
  { m: 'Costas', el: (f) => <G><Path d="M48 56 H92 L86 112 H54 Z" fill={f} /></G> },
  { m: 'Tríceps', el: (f) => <G><Rect x={20} y={75} width={13} height={32} rx={6} fill={f} /><Rect x={107} y={75} width={13} height={32} rx={6} fill={f} /></G> },
  { m: 'Glúteos', el: (f) => <G><Ellipse cx={60} cy={128} rx={13} ry={12} fill={f} /><Ellipse cx={80} cy={128} rx={13} ry={12} fill={f} /></G> },
  { m: 'Posterior', el: (f) => <G><Rect x={46} y={144} width={21} height={48} rx={9} fill={f} /><Rect x={73} y={144} width={21} height={48} rx={9} fill={f} /></G> },
  { m: 'Panturrilha', el: (f) => <G><Rect x={48} y={204} width={17} height={36} rx={8} fill={f} /><Rect x={75} y={204} width={17} height={36} rx={8} fill={f} /></G> },
];

function Body({ shapes, selected }: { shapes: Shape[]; selected: string[] }) {
  return (
    <Svg width={140} height={260} viewBox="0 0 140 260">
      {/* silhueta */}
      <Ellipse cx={70} cy={26} rx={15} ry={18} fill={base} />
      <Rect x={62} y={40} width={16} height={12} fill={base} />
      <Path d="M30 52 H110 L104 136 H36 Z" fill={'#1E1E1E'} />
      <Rect x={14} y={60} width={20} height={88} rx={10} fill={'#1E1E1E'} />
      <Rect x={106} y={60} width={20} height={88} rx={10} fill={'#1E1E1E'} />
      <Rect x={44} y={130} width={25} height={120} rx={11} fill={'#1E1E1E'} />
      <Rect x={71} y={130} width={25} height={120} rx={11} fill={'#1E1E1E'} />
      {shapes.map((s) => <React.Fragment key={s.m}>{s.el(selected.includes(s.m) ? colors.accent : base)}</React.Fragment>)}
    </Svg>
  );
}

export function MuscleMap({ selected, onToggle }: { selected: string[]; onToggle: (m: Muscle) => void }) {
  return (
    <View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-around' }} accessibilityLabel="Mapa muscular, frente e costas">
        <Body shapes={front} selected={selected} />
        <Body shapes={back} selected={selected} />
      </View>
      {/* seleção pelos chips: acessível e igual em todas as plataformas */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 12 }}>
        {MUSCLES.map((m) => <Chip key={m} label={m} active={selected.includes(m)} onPress={() => onToggle(m)} />)}
      </View>
    </View>
  );
}
