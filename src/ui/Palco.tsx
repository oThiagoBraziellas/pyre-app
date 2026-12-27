import React from 'react';
import { useWindowDimensions, View, type ViewStyle } from 'react-native';
import { Txt } from './components';
import { Figure, type ArtKey } from './figure';
import { colors, radius } from './theme';
export function Ator({ move, size, speed = 0.8, label }: { move: ArtKey; size: number; speed?: number; color?: string; label?: string }) {
  return <Figure move={move} size={size} speed={speed} label={label}/>;
}

export function Palco({ move, title, note, art = 168, titleSize = 34, lift = 28, children, bottom, style, still }: { /** dentro de um cartão que já é botão: a figura não recebe toque */ still?: boolean; /** quanto a figura sobe ao lado do cabeçalho; 0 quando há botão à direita */ lift?: number; move: ArtKey; title?: string; note?: string; art?: number; titleSize?: number; children?: React.ReactNode; bottom?: React.ReactNode; style?: ViewStyle }) {
  const { width, fontScale } = useWindowDimensions();
  const [measured, measure] = React.useState(0);
  const room = measured || Math.min(530, width - 40);
  const actor = Math.min(art, Math.round(room * (fontScale > 1.15 ? .26 : .42)));
  const stacked = room < 305 || fontScale > 1.2 || (title?.split(/\s+/).some(w => w.length > 13) ?? false);
  return <View onLayout={e=>measure(e.nativeEvent.layout.width)} style={{backgroundColor: colors.accent, borderRadius: radius.sheet, paddingHorizontal: 18, paddingTop: children ? 6 : 16, paddingBottom: 18, ...style}}>
    {children}
    <View style={{flexDirection: stacked ? 'column-reverse' : 'row', alignItems: stacked?'flex-start':'center', gap: 10, marginVertical: 6}}>
      <View style={{...(stacked ? {width:'100%' as const} : {flex:1}),gap:6}}>
        {title ? <Txt accessibilityRole="header" weight="bold" size={Math.min(titleSize, room<350?24:28)} color={colors.onPrimary}>{title}</Txt> : null}
        {note ? <Txt weight="medium" size={14} color={colors.onPrimary}>{note}</Txt>:null}
      </View>
      <Figure move={move} size={actor} speed={still?0:0.75}/>
    </View>
    {bottom}
  </View>;
}
