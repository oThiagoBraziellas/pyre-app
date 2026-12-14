import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Platform } from 'react-native';
import { motion } from '../tokens';

export const Reduced = createContext(true);
export function MotionProvider({ children }: { children: React.ReactNode }) {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then(v => { if (live) setReduced(v); }).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => { live = false; sub.remove(); };
  }, []);
  return <Reduced.Provider value={reduced}>{children}</Reduced.Provider>;
}

export function useTween(target: number, duration: number = motion.reveal, native = false) {
  const reduced = useContext(Reduced);
  const value = useRef(new Animated.Value(reduced ? target : 0)).current;
  useEffect(() => {
    if (reduced) { value.setValue(target); return; }
    const animation = Animated.timing(value, { toValue: target, duration, useNativeDriver: native && Platform.OS !== 'web' });
    animation.start();
    return () => animation.stop();
  }, [target, duration, native, value, reduced]);
  return value;
}

export function Reveal({ children }: { children: React.ReactNode }) {
  const t = useTween(1, motion.transition, true);
  return <Animated.View style={{ opacity: t, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }}>{children}</Animated.View>;
}
