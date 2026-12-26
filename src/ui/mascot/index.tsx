import React from 'react';
import { View, type ViewStyle } from 'react-native';
import { Button, Card, Icon, Muted, Row, Txt } from '../components';
import { Reveal } from '../motion';
import { colors } from '../theme';
import { Ator } from '../Palco';
import type { ArtKey } from '../figure';
import { PyreFace, type Mood } from './Pyre';

export { PyreFace, type Mood } from './Pyre';

/** O Pyre em destaque: só a cabeça. */
export function PyreHero({ size = 200, mood, label, style }: { size?: number; mood?: Mood; label?: string; style?: ViewStyle }) {
  return <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>
    <Reveal from="escala"><PyreFace mood={mood} label={label} size={size * 0.8} /></Reveal>
  </View>;
}

/** Fala do Pyre: rosto e recado curto. */
export function PyreSays({ children, note, mood = 'feliz', onPress, style }: { children: React.ReactNode; note?: string; mood?: Mood; onPress?: () => void; style?: ViewStyle }) {
  return <Card onPress={onPress} style={{ paddingVertical: 12, ...style }}><Row style={{ gap: 14 }}>
    <PyreFace mood={mood} size={60} />
    <View style={{ flex: 1 }}><Txt size={16} weight="semibold">{children}</Txt>{note ? <Muted size={14} style={{ marginTop: 2 }}>{note}</Muted> : null}</View>
    {onPress ? <Icon name="chevron-forward" size={18} color={colors.textDim} /> : null}
  </Row></Card>;
}

/** Tela ou lista vazia: a figura procura junto. */
export function PyreEmpty({ children, move = 'procurar', action, onAction }: { children: React.ReactNode; move?: ArtKey; action?: string; onAction?: () => void }) {
  return <View style={{ alignItems: 'center', gap: 12, paddingVertical: 18 }}>
    <Ator move={move} size={150} /><Txt size={17} weight="medium" center style={{ maxWidth: 300 }}>{children}</Txt>
    {action ? <Button title={action} small onPress={onAction} style={{ marginTop: 4 }} /> : null}
  </View>;
}
