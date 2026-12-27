import React, { useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton, Row, Txt, Wordmark } from './components';
import { Figure } from './figure';
import { breakpoints } from './tokens';
import { colors } from './theme';

const WORD = 2.22; // largura de RITMO em relação ao corpo da letra

/** Pôster da entrada: a frase em letra de placa e as quatro áreas do app na frente dela. */
function Arte() {
  const [{ w, h }, setBox] = useState({ w: 0, h: 0 });
  // Em pé, a frase ocupa a largura e os adesivos ficam na base. Deitado, frase à esquerda e adesivos à direita.
  const tall = h > w * 0.85;
  const type = tall ? Math.min((w - 40) / WORD, h * 0.4) : Math.min(w * 0.23, h * 0.42);
  const left = tall ? (w - type * WORD) / 2 : 24; const top = tall ? Math.max(0, h * 0.4 - type) : h * 0.03;
  const man = tall ? h * 0.56 : h * 0.98; const s = tall ? Math.min(w * 0.36, h * 0.34) : h * 0.4;
  const at = (x: number, y: number) => ({ position: 'absolute' as const, left: x, top: y });
  return <View aria-hidden style={{ flex: 1, overflow: 'hidden' }} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
    {w > 0 && h > 60 ? <>
      {['SEU', 'RITMO'].map((t, i) => <Txt key={t} size={type} weight="display" allowFontScaling={false} numberOfLines={1} style={{ ...at(left, top + type * (0.78 * i - 0.13)), letterSpacing: -type * 0.015 }}>{t}</Txt>)}
      <Figure move="dormir" size={tall ? type * 0.66 : s * 0.8} style={tall ? at(left + type * 1.42, top + type * 0.02) : at(20, h - s * 0.86)} />
      <Figure move={tall ? 'desenvolvimento-barra' : 'desenvolvimento'} size={man} speed={0.6} style={at((tall ? w * 0.5 : w * 0.72) - man / 2, h - man)} />
      <Figure move="comer" size={s} style={at(tall ? w * 0.03 : w * 0.72 - s * 1.42, h - s * 1.02)} />
      <Figure move="ler" size={s * 0.94} style={at(tall ? w * 0.97 - s * 0.94 : w - s * 1.02, h - s * 0.98)} />
    </> : null}
  </View>;
}

/** Telas antes de entrar: pôster em cima no celular e ao lado no computador. */
export function Entrada({ children, onBack, tall }: { children: React.ReactNode; onBack?: () => void; tall?: boolean }) {
  const { width, height } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const wide = width >= breakpoints.tablet;
  const poster = <View style={{ backgroundColor: colors.accent, paddingTop: top, ...(wide ? { flex: 1.15 } : { height: top + Math.max(tall ? 260 : 190, height * (tall ? 0.6 : 0.36)) }) }}>
    <Row style={{ minHeight: 56, paddingHorizontal: onBack ? 8 : 24, paddingTop: 6, justifyContent: 'space-between' }}>
      {onBack ? <IconButton name="chevron-back" label="Voltar" onPress={onBack} /> : null}
      <View style={{ paddingRight: onBack ? 16 : 0 }}><Wordmark /></View>
    </Row>
    <Arte />
  </View>;
  const form = <View style={{ width: '100%', maxWidth: 440, alignSelf: 'center', paddingHorizontal: 24, paddingTop: 28, paddingBottom: bottom + 24, ...(wide || tall ? { flexGrow: 1, justifyContent: 'center' } : null) }}>{children}</View>;
  if (wide) return <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.bg }}>
    {poster}<ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">{form}</ScrollView>
  </View>;
  return <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">{poster}{form}</ScrollView>;
}
