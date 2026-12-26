import React, { useContext, useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, View, type ViewStyle } from 'react-native';
import { Glow } from './Glow';
import { Icon, Row, Txt } from './components';
import { Reduced, useCount, useLoop } from './motion';
import { colors, glow, radius } from './theme';

/** Cartão com a borda em brasa, que pulsa devagar. Um por tela: é o que importa agora. */
export function HotCard({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const t = useLoop(1500);
  return (
    <View style={[{ backgroundColor: colors.surface, borderRadius: radius.lg, padding: 22, overflow: 'hidden' }, style]}>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: radius.lg, boxShadow: glow.card, opacity: t.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }) }} />
      {children}
    </View>
  );
}

/** Fundo de fogo em movimento, só com manchas de luz. */
export function Flames() {
  const a = useLoop(1900); const b = useLoop(2700);
  const box = { position: 'absolute' as const, width: '150%' as const, height: '150%' as const };
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'hidden', backgroundColor: colors.accent }}>
      <Animated.View style={[box, { right: '-60%', bottom: '-70%', transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [14, -22] }) }, { scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.18] }) }] }]}><Glow color="#FFD43B" opacity={1} /></Animated.View>
      <Animated.View style={[box, { left: '-55%', top: '-95%', transform: [{ translateX: b.interpolate({ inputRange: [0, 1], outputRange: [-10, 24] }) }] }]}><Glow color="#120303" opacity={1} /></Animated.View>
      <Animated.View style={[box, { right: '-75%', top: '-90%', transform: [{ translateY: b.interpolate({ inputRange: [0, 1], outputRange: [18, -12] }) }] }]}><Glow color="#5C0A04" opacity={0.95} /></Animated.View>
    </View>
  );
}

/** Sequência de semanas em chamas. */
export function StreakCard({ weeks, style, onPress }: { weeks: number; style?: ViewStyle; onPress?: () => void }) {
  const n = Math.round(useCount(weeks));
  return (
    <Pressable disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={weeks ? `Sequência de ${weeks} ${weeks === 1 ? 'semana' : 'semanas'}` : 'Comece a sequência'}
      style={[{ borderRadius: radius.lg, overflow: 'hidden', padding: 18, minHeight: 132, justifyContent: 'space-between' }, style]}>
      <Flames />
      <Row style={{ gap: 6, alignSelf: 'flex-end' }}><Icon name="flame" size={18} /><Txt size={14} weight="medium">sequência</Txt></Row>
      {weeks ? <Txt size={34} weight="bold" num>{n} <Txt size={22} weight="bold">{weeks === 1 ? 'semana' : 'semanas'}</Txt></Txt> : <Txt size={24} weight="bold">Acenda{'\n'}a chama</Txt>}
    </Pressable>
  );
}

const SPARKS = Array.from({ length: 26 }, (_, i) => ({ x: (i * 37) % 100, d: (i * 173) % 900, s: 4 + (i * 7) % 7, w: ((i * 53) % 70) - 35, c: [colors.accent, colors.ember, '#FFD43B', '#FFFFFF'][i % 4] }));
/** Brasas que sobem uma vez: treino ou corrida concluídos. */
export function Embers({ height = 420 }: { height?: number }) {
  const reduced = useContext(Reduced);
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (!reduced) Animated.timing(t, { toValue: 1, duration: 2600, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' }).start(); }, [t, reduced]);
  if (reduced) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height, overflow: 'hidden' }}>
      {SPARKS.map((p, i) => {
        const a = p.d / 2600; const range = [a, a + 0.12, Math.min(1, a + 0.62)];
        return <Animated.View key={i} style={{ position: 'absolute', bottom: 0, left: `${p.x}%`, width: p.s, height: p.s, borderRadius: p.s, backgroundColor: p.c,
          opacity: t.interpolate({ inputRange: range, outputRange: [0, 1, 0], extrapolate: 'clamp' }),
          transform: [{ translateY: t.interpolate({ inputRange: [range[0], range[2]], outputRange: [0, -height], extrapolate: 'clamp' }) }, { translateX: t.interpolate({ inputRange: [range[0], range[2]], outputRange: [0, p.w], extrapolate: 'clamp' }) }] }} />;
      })}
    </View>
  );
}
