import React from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';
import { colors } from './theme';

// No navegador do computador, renderiza o app dentro de um "aparelho" 9:16 de até 430 px.
// No celular (nativo ou navegador estreito), ocupa a tela inteira.
export function WebShell({ children }: { children: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  if (Platform.OS !== 'web' || width <= 500) return <View style={{ flex: 1, backgroundColor: colors.bg }}>{children}</View>;
  const h = Math.min(height - 40, 932);
  const w = Math.min(430, Math.round((h * 9) / 16));
  return (
    <View style={{ flex: 1, backgroundColor: colors.outside, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: w, height: h, backgroundColor: colors.bg, borderRadius: 36, borderWidth: 1, borderColor: colors.border, overflow: 'hidden',
        // transform cria um bloco de contenção: modais e elementos fixos ficam dentro do aparelho
        transform: [{ translateZ: 0 }] as never }}>
        {children}
      </View>
    </View>
  );
}
