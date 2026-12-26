import React, { useState } from 'react';
import { View } from 'react-native';
import { exerciseByName } from '@/state/catalog';
import { Button, Row } from '../components';
import { Glow } from '../Glow';
import { Reveal } from '../motion';
import { colors, radius } from '../theme';
import { Figure } from './Figure';

export { Figure } from './Figure';

type Props = React.ComponentProps<typeof Figure>;

/** Exercício em destaque, com luz atrás. */
export function FigureHero({ size = 200, color = colors.accent, style, ...p }: Props & { color?: string }) {
  return <View pointerEvents="none" style={[{ width: size, height: size }, style]}><Glow color={color} /><Reveal from="direita"><Figure {...p} size={size} /></Reveal></View>;
}
/** Exercício pelo nome. Nome fora do catálogo (ficha antiga) mostra a pessoa em pé. */
export function ExerciseFigure({ name, ...p }: Omit<Props, 'move'> & { name?: string }) {
  const e = name ? exerciseByName(name) : undefined;
  return <Figure move={e?.key ?? 'caminhada'} muscle={e?.muscle} live={e ? undefined : false} {...p} />;
}
export const ExerciseThumb = ({ name, size = 62 }: { name: string; size?: number }) =>
  <View style={{ width: size, height: size, borderRadius: radius.md, backgroundColor: '#5B5862', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}><ExerciseFigure name={name} live={false} size={size - 2} /></View>;

/** Demonstração grande, com velocidade. */
export function ExerciseDemonstration({ name, size = 260 }: { name: string; size?: number }) {
  const [speed, setSpeed] = useState(1);
  return <View style={{ alignItems: 'center' }}>
    <View style={{ width: size, height: size }}><Glow opacity={0.4} /><ExerciseFigure name={name} size={size} speed={speed} live={speed > 0} label={`Demonstração de ${name}`} /></View>
    <Row style={{ gap: 8 }}>{([[0, 'Parado'], [0.5, 'Devagar'], [1, 'Normal']] as const).map(([v, l]) => <Button key={v} title={l} small variant={speed === v ? 'light' : 'ghost'} onPress={() => setSpeed(v)} />)}</Row>
  </View>;
}
