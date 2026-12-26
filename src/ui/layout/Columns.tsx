import React from 'react';
import { useWindowDimensions, View } from 'react-native';
import { breakpoints } from '../tokens';

export function Columns({ main, detail }: { main: React.ReactNode; detail: React.ReactNode }) {
  const wide = useWindowDimensions().width >= breakpoints.tablet;
  return <View style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 48 : 0, alignItems: 'stretch' }}>
    <View style={wide && { flex: 1.2, minWidth: 0 }}>{main}</View>
    <View style={wide && { flex: 1, minWidth: 0 }}>{detail}</View>
  </View>;
}
