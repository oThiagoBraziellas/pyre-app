import React from 'react';
import { View, type ViewStyle } from 'react-native';
import { Button, Card, Icon, Muted, Row, Txt } from '../components';
import { Glow } from '../Glow';
import { Reveal } from '../motion';
import { colors } from '../theme';
import { PyreFace, type Mood } from './Pyre';

export { PyreFace, type Mood } from './Pyre';

/** O Pyre em destaque: a cabeça, com brasa atrás. */
export function PyreHero({ size = 200, color = colors.accent, mood, label, style }: { size?: number; color?: string; mood?: Mood; label?: string; style?: ViewStyle }) {
  return <View pointerEvents="none" style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>
    <Glow color={color} style={{ left: -size * 0.12, right: -size * 0.12, top: -size * 0.12, bottom: -size * 0.12 }} />
    <Reveal from="escala"><PyreFace mood={mood} label={label} size={size * 0.74} /></Reveal>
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

/** Tela ou lista vazia. */
export function PyreEmpty({ children, mood, action, onAction }: { children: React.ReactNode; mood?: Mood; action?: string; onAction?: () => void }) {
  return <View style={{ alignItems: 'center', gap: 12, paddingVertical: 18 }}>
    <PyreFace mood={mood} size={104} /><Muted center style={{ maxWidth: 280 }}>{children}</Muted>
    {action ? <Button title={action} small onPress={onAction} style={{ marginTop: 4 }} /> : null}
  </View>;
}
