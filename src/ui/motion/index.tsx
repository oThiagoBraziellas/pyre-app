import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, type StyleProp, type ViewStyle } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useStore } from '@/state/store';
import { motion } from '../tokens';

const native = Platform.OS !== 'web';
const initial = () => !native && typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
export const Reduced = createContext(false);
export function MotionProvider({ children }: { children: React.ReactNode }) {
  const preference = useStore((s) => s.data.settings.main?.reduceMotion);
  const [reduced, setReduced] = useState(initial);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then(v => { if (live) setReduced(v); }).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => { live = false; sub.remove(); };
  }, []);
  return <Reduced.Provider value={reduced || !!preference}>{children}</Reduced.Provider>;
}

export function useTween(target: number, duration: number = motion.reveal, driver = false) {
  const reduced = useContext(Reduced);
  const value = useRef(new Animated.Value(reduced ? target : 0)).current;
  useEffect(() => {
    if (reduced) { value.setValue(target); return; }
    const animation = Animated.timing(value, { toValue: target, duration, easing: Easing.out(Easing.cubic), useNativeDriver: driver && native });
    animation.start();
    return () => animation.stop();
  }, [target, duration, driver, value, reduced]);
  return value;
}

/** Entrada forte ao abrir a tela; `i` escalona os blocos e `from` escolhe o lado. */
export function Reveal({ children, i = 0, from = 'baixo', style }: { children: React.ReactNode; i?: number; from?: 'baixo' | 'direita' | 'escala'; style?: StyleProp<ViewStyle> }) {
  const reduced = useContext(Reduced);
  const t = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  useFocusEffect(useCallback(() => {
    if (reduced) { t.setValue(1); return; }
    const a = Animated.spring(t, { toValue: 1, delay: i * 55, speed: 16, bounciness: 7, useNativeDriver: native });
    a.start();
    return () => { a.stop(); t.setValue(0); };
  }, [reduced, t, i]));
  const move = from === 'escala' ? { scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.82, 1] }) }
    : from === 'direita' ? { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [90, 0] }) }
    : { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [34, 0] }) };
  return <Animated.View style={[style, { opacity: t.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 1, 1] }), transform: [move] }]}>{children}</Animated.View>;
}

/** Vai e volta de 0 a 1 enquanto a tela está aberta. Parado para quem reduz movimento. */
export function useLoop(duration: number, on = true) {
  const reduced = useContext(Reduced);
  const v = useRef(new Animated.Value(0)).current;
  useFocusEffect(useCallback(() => {
    if (reduced || !on) { v.setValue(0); return; }
    const step = (toValue: number) => Animated.timing(v, { toValue, duration, easing: Easing.inOut(Easing.quad), useNativeDriver: native });
    const a = Animated.loop(Animated.sequence([step(1), step(0)]));
    a.start();
    return () => a.stop();
  }, [reduced, on, v, duration]));
  return v;
}

/** Número que sobe até o valor. Devolve o valor já no meio do caminho para a tela formatar. */
export function useCount(target: number, duration = 800) {
  const reduced = useContext(Reduced);
  const [n, setN] = useState(reduced ? target : 0);
  const from = useRef(n);
  useEffect(() => {
    if (reduced) { setN(target); return; }
    const start = Date.now(); const a = from.current; let frame = 0;
    const tick = () => {
      const p = Math.min(1, (Date.now() - start) / duration);
      const v = p === 1 ? target : a + (target - a) * (1 - (1 - p) ** 3);
      from.current = v; setN(v);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, reduced]);
  return n;
}
