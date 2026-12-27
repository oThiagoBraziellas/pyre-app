import React, { useState } from 'react';
import { Image, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton, Txt, Wordmark } from './components';
import { breakpoints } from './tokens';
import { colors } from './theme';

const DIA = [
  ['07:00', 'Café', require('../../assets/entrada/cafe.webp')], ['09:00', 'Trabalho', require('../../assets/entrada/estudo.webp')],
  ['18:30', 'Treino', require('../../assets/entrada/costas.webp')], ['20:45', 'Estudo', require('../../assets/entrada/leitura.webp')], ['22:45', 'Sono', require('../../assets/entrada/cama.webp')],
] as const;

/** Um dia em cinco faixas diagonais, do café ao sono. Em cada foto o horário está escrito. */
function Faixas({ top }: { top: number }) {
  const [{ w, h }, setBox] = useState({ w: 0, h: 0 });
  const rise = Math.tan(6.5 * Math.PI / 180) * w; // quanto a diagonal sobe de um lado ao outro
  const step = (h - rise / 2) / DIA.length; const photo = step + rise + 16;
  return <View aria-hidden style={{ flex: 1, overflow: 'hidden' }} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
    {w > 0 ? DIA.map(([at, name, src], i) => <View key={at} style={{ position: 'absolute', left: 0, right: 0, top: i * step - (i ? 0 : rise), height: step - 6 + (i ? 0 : rise), overflow: 'hidden', transform: [{ skewY: '-6.5deg' }] }}>
      <Image source={src} resizeMode="cover" style={{ position: 'absolute', left: 0, width: w, top: i ? -rise / 2 - 8 : 0, height: photo + (i ? 0 : rise), transform: [{ skewY: '6.5deg' }] }} />
    </View>) : null}
    {w > 0 ? DIA.map(([at, name], i) => <View key={at} style={{ position: 'absolute', left: 24, top: Math.max(top + 4, i * step + step / 2 + rise / 2 - 22), flexDirection: 'row', gap: 10 }}>
      <Txt size={15} weight="bold" num>{at}</Txt><Txt size={15} weight="medium">{name}</Txt>
    </View>) : null}
  </View>;
}

/** Telas antes de entrar. `tall` é a de boas-vindas; no computador as faixas ficam sempre ao lado. */
export function Entrada({ children, onBack, tall }: { children: React.ReactNode; onBack?: () => void; tall?: boolean }) {
  const { width, height } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const wide = width >= breakpoints.tablet;
  const form = <View style={{ width: '100%', maxWidth: 440, alignSelf: 'center', paddingHorizontal: 24, paddingBottom: bottom + 28, ...(wide ? { flexGrow: 1, justifyContent: 'center' } : tall ? { flexGrow: 1, justifyContent: 'flex-end', paddingTop: 20 } : { paddingTop: onBack ? 0 : top + 40 }) }}>
    {onBack ? <View style={{ marginLeft: -12, marginTop: wide ? 0 : top + 6, marginBottom: wide ? 12 : 40, alignSelf: 'flex-start' }}><IconButton name="chevron-back" label="Voltar" onPress={onBack} /></View> : null}
    <View style={{ marginBottom: 20 }}><Wordmark /></View>{children}
  </View>;
  if (wide) return <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.bg }}>
    <View style={{ flex: 1.1 }}><Faixas top={top} /></View><ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">{form}</ScrollView>
  </View>;
  return <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
    {tall ? <View style={{ height: Math.max(200, Math.min(height * 0.6, height - 350)) }}><Faixas top={top} /></View> : null}{form}
  </ScrollView>;
}
