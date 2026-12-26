import React, { useId } from 'react';
import { View, type ViewStyle } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { colors } from './theme';

/** Mancha de luz atrás das coisas. */
export function Glow({ color = colors.accent, opacity = 0.75, style }: { color?: string; opacity?: number; style?: ViewStyle }) {
  const id = useId().replace(/\W/g, '');
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }, style]}>
      <Svg width="100%" height="100%">
        <Defs><RadialGradient id={id}><Stop offset="0" stopColor={color} stopOpacity={opacity} /><Stop offset="0.55" stopColor={color} stopOpacity={opacity * 0.28} /><Stop offset="1" stopColor={color} stopOpacity={0} /></RadialGradient></Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
