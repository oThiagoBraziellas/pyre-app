import React, { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { colors } from './theme';

export function CardLight({ active }: { active: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id={id} cx="94%" cy="0%" rx="85%" ry="125%">
            <Stop offset="0" stopColor={active ? colors.accent : '#FFFFFF'} stopOpacity={active ? 0.62 : 0.13} />
            <Stop offset="1" stopColor={active ? colors.bordeaux : '#FFFFFF'} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
      <Svg width={180} height={180} style={{ position: 'absolute', right: 0 }}>
        <Defs>
          <LinearGradient id={id + 'edge'} x1="0%" y1="100%" x2="100%" y2="0%">
            <Stop offset="0" stopColor="white" stopOpacity={0} />
            <Stop offset="1" stopColor="white" stopOpacity={active ? 0.16 : 0.055} />
          </LinearGradient>
        </Defs>
        <Path d="M0 180L180 0H132L0 132Z M0 119L119 0H116L0 116Z" fill={`url(#${id}edge)`} />
      </Svg>
    </View>
  );
}
