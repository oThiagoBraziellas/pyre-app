import React from 'react';
import { useWindowDimensions, View, type ViewStyle } from 'react-native';
import { Muted, Row, Txt } from './components';
import { Figure, type ArtKey } from './figure';
import { scenes } from './figure/scenes';

/** Abertura de uma tela: o que importa agora em letra grande, com o exercício ao lado quando há um. */
export function Palco({ move, over, title, note, art = 116, bottom, style }: { move?: ArtKey; /** linha pequena em cima do título */ over?: React.ReactNode; title?: string; note?: string; art?: number; bottom?: React.ReactNode; style?: ViewStyle }) {
  const { width, fontScale } = useWindowDimensions();
  const figure = move && !(move in scenes) && fontScale <= 1.2 && width >= 340;
  return <View style={{ paddingVertical: 4, ...style }}>
    <Row style={{ gap: 12 }}>
      <View style={{ flex: 1, gap: 5 }}>
        {over}
        {title ? <Txt accessibilityRole="header" weight="bold" size={title.length > 26 || width < 350 ? 25 : 31}>{title}</Txt> : null}
        {note ? <Muted num>{note}</Muted> : null}
      </View>
      {figure ? <Figure move={move} size={art} speed={0.75} /> : null}
    </Row>
    {bottom}
  </View>;
}
