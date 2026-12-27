import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTween } from './motion';
import { colors } from './theme';

const N = 60;
/** Mostrador do descanso, do foco e do jejum: sessenta riscos que se acendem. `value` vai de 0 a 1. */
export function Ring({ value, size = 240, color = colors.accent, children }: { value: number; size?: number; /** cor da ponta */ color?: string; children?: React.ReactNode }) {
  const target = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
  const tween = useTween(target, 500);
  const [shown, setShown] = useState(target);
  useEffect(() => { const l = tween.addListener((e) => setShown(e.value)); return () => tween.removeListener(l); }, [tween]);
  const lit = Math.round(shown * N); const c = size / 2; const long = size * 0.075;
  const lines = (from: number, to: number) => Array.from({ length: Math.max(0, to - from) }, (_, k) => {
    const i = from + k; const a = (i * 6 - 90) * Math.PI / 180; const r = c - 3; const q = r - long * (i % 15 ? 0.82 : 1);
    return `M${c + Math.cos(a) * q} ${c + Math.sin(a) * q}L${c + Math.cos(a) * r} ${c + Math.sin(a) * r}`;
  }).join('') || 'M0 0';
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }} aria-hidden>
        <Path d={lines(lit, N)} stroke={colors.surface3} strokeWidth={3.2} strokeLinecap="round" />
        <Path d={lines(0, Math.max(0, lit - 1))} stroke={colors.text} strokeWidth={3.2} strokeLinecap="round" />
        {lit ? <Path d={lines(lit - 1, lit)} stroke={color} strokeWidth={6} strokeLinecap="round" /> : null}
      </Svg>
      {children}
    </View>
  );
}
