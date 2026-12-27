import React, { useContext, useEffect, useMemo, useRef } from 'react';
import { Animated, PanResponder, Platform, View } from 'react-native';
import type { Profile } from '@/state/models';
import { Row, Txt, Wordmark } from './components';
import { Figure, type ArtKey } from './figure';
import { Reduced } from './motion';
import { colors, radius } from './theme';

const native = Platform.OS !== 'web';
const BY_MUSCLE: Record<string, ArtKey> = { Ombro: 'desenvolvimento', Peito: 'supino', Bíceps: 'rosca-direta', Abdômen: 'canivete', Quadríceps: 'agachamento', Costas: 'barra-fixa', Tríceps: 'paralelas', Glúteos: 'elevacao-pelvica', Posterior: 'terra', Panturrilha: 'panturrilha', Antebraço: 'rosca-punho' };
/** A figura que representa a pessoa: o músculo que ela escolheu, o lugar e o tipo de treino. */
export const figureFor = (p: Pick<Profile, 'trainingType' | 'place'> & { priorityMuscles?: string[] }): ArtKey =>
  p.trainingType === 'corrida' ? 'corrida' : p.trainingType === 'esportes' ? 'salto-caixa' : BY_MUSCLE[p.priorityMuscles?.[0] ?? ''] ?? (p.place === 'casa' ? 'flexao' : 'agachamento');

/** Carteirinha de atleta: a identidade da pessoa no app. Inclina com o dedo ou o mouse. */
export function Carteira({ name, move, days, stats, onPress, tag }: { name: string; tag?: string; move: ArtKey; days: number[]; stats: [string, string][]; onPress?: () => void }) {
  const reduced = useContext(Reduced);
  const tilt = useRef(new Animated.ValueXY()).current;
  const enter = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  const box = useRef<React.ComponentRef<typeof View>>(null);
  useEffect(() => { if (reduced) { enter.setValue(1); return; } const a = Animated.spring(enter, { toValue: 1, speed: 9, bounciness: 10, useNativeDriver: native }); a.start(); return () => a.stop(); }, [enter, reduced]);
  const rest = () => Animated.spring(tilt, { toValue: { x: 0, y: 0 }, speed: 10, bounciness: 14, useNativeDriver: native }).start();
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => false, onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderMove: (_, g) => tilt.setValue({ x: Math.tanh(g.dx / 140), y: Math.tanh(g.dy / 140) }), onPanResponderRelease: rest, onPanResponderTerminate: rest,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), []);
  const hover = native || reduced ? null : {
    onPointerMove: (e: { nativeEvent: PointerEvent }) => { const r = (box.current as unknown as HTMLElement).getBoundingClientRect(); tilt.setValue({ x: ((e.nativeEvent.clientX - r.left) / r.width - 0.5) * 1.4, y: ((e.nativeEvent.clientY - r.top) / r.height - 0.5) * 1.4 }); },
    onPointerLeave: rest,
  };
  const deg = (v: Animated.Value, by: number) => v.interpolate({ inputRange: [-1, 1], outputRange: [`${-by}deg`, `${by}deg`] });
  return <View ref={box} {...(reduced ? null : pan.panHandlers)} {...(hover as object)}>
    <Animated.View accessible accessibilityLabel={`Carteirinha de ${name}. ${stats.map((x) => x.join(': ')).join('. ')}`} onTouchEnd={onPress} style={{ backgroundColor: colors.accent, borderRadius: radius.sheet, padding: 18, overflow: 'hidden', opacity: enter,
      transform: [{ perspective: 900 }, { scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }, { rotateZ: enter.interpolate({ inputRange: [0, 1], outputRange: ['-9deg', '0deg'] }) }, { rotateY: deg(tilt.x, 11) }, { rotateX: deg(tilt.y, -9) }] }}>
      <Row style={{ justifyContent: 'space-between' }}><Wordmark />{tag ? <Txt size={13} weight="bold" color={colors.onPrimary}>{tag}</Txt> : null}</Row>
      <Row style={{ alignItems: 'flex-end', minHeight: 156 }}>
        <Txt size={name.length > 9 ? 36 : 52} weight="display" color={colors.onPrimary} style={{ flex: 1 }} numberOfLines={2}>{name}</Txt>
        <Animated.View style={{ transform: [{ translateX: Animated.multiply(tilt.x, 12) }, { translateY: Animated.multiply(tilt.y, 8) }] }}><Figure move={move} size={156} speed={0.7} color={colors.onPrimary} /></Animated.View>
      </Row>
      {days.length ? <Row style={{ gap: 5, marginTop: 12 }}>{[1, 2, 3, 4, 5, 6, 0].map((d, i) => { const on = days.includes(d); return <View key={d} style={{ flex: 1, height: 30, borderRadius: 7, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.onPrimary, backgroundColor: on ? colors.onPrimary : 'transparent' }}><Txt size={14} weight="bold" color={on ? colors.onLight : colors.onPrimary}>{'STQQSSD'[i]}</Txt></View>; })}</Row> : null}
      <Row style={{ gap: 14, marginTop: 14, alignItems: 'flex-start' }}>{stats.map(([label, value]) => <View key={label} style={{ flex: 1 }}><Txt size={24} weight="display" num color={colors.onPrimary}>{value}</Txt><Txt size={12} weight="medium" color={colors.onPrimary}>{label}</Txt></View>)}</Row>
    </Animated.View>
  </View>;
}
