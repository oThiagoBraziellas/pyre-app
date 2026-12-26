import React, { useContext, useEffect, useState } from 'react';
import { Image, View, type ViewStyle } from 'react-native';
import { exerciseByName } from '@/state/catalog';
import { Button, Row, Txt } from '../components';
import { Reduced } from '../motion';
import { colors } from '../theme';
import { FRAMES, THUMBS, type MoveKey } from './frames';

// Vai e volta, segurando um tempo a mais em cada ponta.
const ORDER: Record<number, number[]> = { 1: [0], 2: [0, 0, 1, 1], 3: [0, 0, 1, 2, 2, 1] };

/** Exercício em desenho de linha, alternando as posições. `speed` 0 ou movimento reduzido deixam parado. */
export function Figure({ move, size = 200, speed = 1, color = colors.text, label, style }: { move: MoveKey; size?: number; speed?: number; color?: string; label?: string; style?: ViewStyle }) {
  const reduced = useContext(Reduced);
  const [step, setStep] = useState(0);
  const frames = FRAMES[move]; const order = ORDER[frames.length];
  useEffect(() => {
    if (reduced || !speed) return;
    const t = setInterval(() => setStep((n) => n + 1), 300 / speed);
    return () => clearInterval(t);
  }, [reduced, speed]);
  const now = order[step % order.length];
  return (
    <View style={[{ width: size, height: size }, style]} accessible={!!label} accessibilityRole={label ? 'image' : undefined} accessibilityLabel={label} aria-hidden={label ? undefined : true}>
      {/* todas montadas: trocar só a opacidade não pisca */}
      {frames.map((src, i) => <Image key={i} source={src} fadeDuration={0} style={{ position: 'absolute', width: size, height: size, tintColor: color, opacity: i === now ? 1 : 0 }} />)}
    </View>
  );
}
/** Exercício pelo nome. Nome fora do catálogo (ficha antiga) não tem desenho. */
export function ExerciseFigure({ name, ...p }: Omit<React.ComponentProps<typeof Figure>, 'move'> & { name?: string }) {
  const e = name ? exerciseByName(name) : undefined;
  return e ? <Figure move={e.key} {...p} /> : null;
}

/** Miniatura: linha preta em círculo branco. */
export function MoveThumb({ move, size = 62, style }: { move?: MoveKey; size?: number; style?: ViewStyle }) {
  return <View aria-hidden style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, style]}>
    {move ? <Image source={THUMBS[move]} fadeDuration={0} style={{ width: size * 0.84, height: size * 0.84, tintColor: colors.onLight }} /> : null}
  </View>;
}
export const ExerciseThumb = ({ name, ...p }: { name: string; size?: number; style?: ViewStyle }) => <MoveThumb move={exerciseByName(name)?.key} {...p} />;

/** Miniaturas empilhadas, com o que sobra em número. */
export function ThumbStack({ names, size = 40, max = 3, paper }: { names: string[]; size?: number; max?: number; paper?: boolean }) {
  // No papel o desenho vai direto na folha, sem moldura.
  const ring: ViewStyle = paper ? {} : { borderWidth: 2, borderColor: colors.surface };
  return <Row>
    {names.slice(0, max).map((n, i) => <ExerciseThumb key={n + i} name={n} size={size} style={{ ...ring, marginLeft: i ? -size * (paper ? 0.12 : 0.3) : 0 }} />)}
    {names.length > max ? <View style={{ ...ring, width: paper ? undefined : size, height: size, borderRadius: size / 2, marginLeft: paper ? 0 : -size * 0.3, backgroundColor: paper ? 'transparent' : colors.surface3, alignItems: 'center', justifyContent: 'center' }}><Txt size={paper ? 20 : 12} weight={paper ? 'hand' : 'semibold'} color={paper ? colors.onLight : colors.text}>+{names.length - max}</Txt></View> : null}
  </Row>;
}

/** Demonstração grande, com velocidade. */
export function ExerciseDemonstration({ name, size = 300 }: { name: string; size?: number }) {
  const [speed, setSpeed] = useState(1);
  return <View style={{ alignItems: 'center' }}>
    <ExerciseFigure name={name} size={size} speed={speed} label={`Demonstração de ${name}`} />
    <Row style={{ gap: 8 }}>{([[0, 'Parado'], [0.5, 'Devagar'], [1, 'Normal']] as const).map(([v, l]) => <Button key={v} title={l} small variant={speed === v ? 'light' : 'ghost'} onPress={() => setSpeed(v)} />)}</Row>
  </View>;
}
