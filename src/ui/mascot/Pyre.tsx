import React, { useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Platform, View, type ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import Svg, { ClipPath, Defs, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useStore } from '@/state/store';
import { Reduced, useOnScreen } from '../motion';
import { colors } from '../theme';

export type Mood = 'normal' | 'forca' | 'feliz' | 'sono' | 'curioso' | 'pensando' | 'surpreso' | 'escuta';

// O Pyre é só a cabeça, sem corpo: traçado sobre o mascote do Thiago (Pyre-Referencias.zip, 05-Mascote), grafite,
// três listras na testa e olhos em cápsula acesos. Não tem boca: o humor está nos olhos.
const native = Platform.OS !== 'web';
const BOX = '-60 -60 120 120';
const BLUE = colors.accent; const WHITE = colors.text;
const HEAD = 'M0 -47.8 C-7 -47.8 -12 -46.3 -17 -45 C-22 -43.9 -26 -44 -30 -45.2 C-34 -46.4 -37 -47 -39.5 -47 C-43.5 -47 -45 -43.5 -45.4 -38 C-45.8 -30 -46 -27 -48 -21 C-50.6 -13.5 -52 -5 -52 3 C-52 18 -48 29 -39 36 C-29 43.5 -15 47.7 0 47.7 C15 47.7 29 43.5 39 36 C48 29 52 18 52 3 C52 -5 50.6 -13.5 48 -21 C46 -27 45.8 -30 45.4 -38 C45 -43.5 43.5 -47 39.5 -47 C37 -47 34 -46.4 30 -45.2 C26 -44 22 -43.9 17 -45 C12 -46.3 7 -47.8 0 -47.8Z';
const STRIPES = 'M-6.6 -49 L6.6 -49 C4 -39 1.5 -28 0 -17.6 C-1.5 -28 -4 -39 -6.6 -49Z M-25 -46 C-17 -42.5 -10 -36 -6.4 -25 C-7.5 -34 -10 -41 -15.9 -47Z M25 -46 C17 -42.5 10 -36 6.4 -25 C7.5 -34 10 -41 15.9 -47Z';
/** Olhos por humor: largura, altura, subida e giro para dentro (graus). */
const EYE: Partial<Record<Mood, [number, number, number, number]>> = { forca: [8.4, 15, 1, 16], curioso: [7, 21, -2, 0], pensando: [7, 14, -7, 0], surpreso: [11, 25, -2, 0], escuta: [7.6, 24, -2, 0] };

const spring = (v: Animated.Value, toValue: number, speed = 16, bounciness = 12) => Animated.spring(v, { toValue, speed, bounciness, useNativeDriver: native });
const ease = (v: Animated.Value, toValue: number, duration: number) => Animated.timing(v, { toValue, duration, easing: Easing.inOut(Easing.quad), useNativeDriver: native });

function Eyes({ mood }: { mood: Mood }) {
  const arc = mood === 'feliz' ? 'M-25.5 3 Q-17.5 -11 -9.5 3 M9.5 3 Q17.5 -11 25.5 3' : mood === 'sono' ? 'M-25 0 Q-17.5 6 -10 0 M10 0 Q17.5 6 25 0' : null;
  if (arc) return <><Path d={arc} stroke={WHITE} strokeOpacity={0.16} strokeWidth={12} strokeLinecap="round" fill="none" /><Path d={arc} stroke={WHITE} strokeWidth={6.4} strokeLinecap="round" fill="none" /></>;
  const [w, h, up, turn] = EYE[mood] ?? [7, 21.4, -2, 0];
  return <>{[-1, 1].map((side) => { const tall = mood === 'curioso' && side < 0 ? h * 0.66 : h; return <G key={side} transform={`translate(${side * 17.5} ${up}) rotate(${side * -turn})`}>
    <Rect x={-w / 2 - 3} y={-tall / 2 - 3} width={w + 6} height={tall + 6} rx={w / 2 + 3} fill={WHITE} fillOpacity={0.14} />
    <Rect x={-w / 2} y={-tall / 2} width={w} height={tall} rx={w / 2} fill={WHITE} />
  </G>; })}</>;
}

/**
 * Rosto do Pyre. Respira, pisca e olha para o dedo ou o mouse.
 * Com `play`, reage: toque amassa e faz festa, arrastar estica e volta, segurar faz dormir no carinho.
 */
export function PyreFace({ size = 64, mood = 'normal', live = true, play = size >= 84, label, style }: { size?: number; mood?: Mood; live?: boolean; play?: boolean; label?: string; style?: ViewStyle }) {
  const id = useId().replace(/\W/g, '');
  const reduced = useContext(Reduced);
  const visible = useOnScreen();
  const on = live && !reduced && visible;
  const [react, setReact] = useState<Mood | null>(null);
  const now = react ?? mood;
  const v = useMemo(() => ({ breath: new Animated.Value(0), blink: new Animated.Value(1), squash: new Animated.Value(0), tilt: new Animated.Value(0), look: new Animated.ValueXY(), drag: new Animated.ValueXY() }), []);
  const box = useRef<React.ComponentRef<typeof View>>(null);
  const back = useRef<ReturnType<typeof setTimeout>>(undefined);
  const live2 = useRef({ mood, on, size }); live2.current = { mood, on, size };

  // Respirar e piscar em intervalos soltos: repetição exata parece robô.
  useEffect(() => {
    if (!on) { v.breath.setValue(0); v.blink.setValue(1); return; }
    let timers: ReturnType<typeof setTimeout>[] = [];
    const later = (run: () => void, ms: number) => { timers = [...timers.slice(-6), setTimeout(run, ms)]; };
    const pace = mood === 'sono' ? 2100 : mood === 'forca' ? 620 : 1300;
    const breath = Animated.loop(Animated.sequence([ease(v.breath, 1, pace), ease(v.breath, 0, pace)]));
    breath.start();
    const blink = () => { const shut = [ease(v.blink, 0.08, 70), ease(v.blink, 1, 110)]; Animated.sequence(Math.random() < 0.25 ? [...shut, ...[ease(v.blink, 0.08, 70), ease(v.blink, 1, 110)]] : shut).start(); later(blink, 1800 + Math.random() * 3600); };
    // Sem ninguém por perto ele olha em volta sozinho.
    const glance = () => { spring(v.look.x, (Math.random() * 2 - 1) * 0.8, 6, 2).start(); spring(v.look.y, (Math.random() * 2 - 1) * 0.5, 6, 2).start(); later(glance, 2200 + Math.random() * 3200); };
    later(blink, 900 + Math.random() * 1500); later(glance, 1200);
    return () => { breath.stop(); timers.forEach(clearTimeout); };
  }, [on, mood, v]);

  // Humor novo: dá um pulinho e inclina a cabeça do jeito dele.
  useEffect(() => {
    const tilt = { curioso: 1, escuta: -1, pensando: 0.6, sono: 0.8 }[now as string] ?? 0;
    if (!on) { v.tilt.setValue(tilt); v.squash.setValue(0); return; }
    spring(v.tilt, tilt, 10, 10).start();
    v.squash.setValue(0.7); spring(v.squash, 0, 12, 16).start();
  }, [now, on, v]);

  // No computador os olhos seguem o mouse.
  useEffect(() => {
    if (native || !on || typeof window === 'undefined') return;
    const follow = (e: PointerEvent) => {
      const r = (box.current as unknown as HTMLElement | null)?.getBoundingClientRect?.();
      if (!r || !r.width) return;
      const dx = e.clientX - (r.left + r.width / 2); const dy = e.clientY - (r.top + r.height / 2); const far = Math.max(140, Math.hypot(dx, dy));
      spring(v.look.x, (dx / far) * 1.3, 18, 0).start(); spring(v.look.y, (dy / far) * 1.3, 18, 0).start();
    };
    window.addEventListener('pointermove', follow, { passive: true });
    return () => window.removeEventListener('pointermove', follow);
  }, [on, v]);
  useEffect(() => () => clearTimeout(back.current), []);

  const pan = useMemo(() => {
    let hold: ReturnType<typeof setTimeout> | undefined; let held = false;
    const feel = (m: Mood, ms: number) => { setReact(m); clearTimeout(back.current); back.current = setTimeout(() => setReact(null), ms); };
    const buzz = () => { if (useStore.getState().data.settings.main?.haptics !== false) void Haptics.selectionAsync().catch(() => {}); };
    const end = () => { clearTimeout(hold); if (!live2.current.on) return; spring(v.drag.x, 0, 10, 18).start(); spring(v.drag.y, 0, 10, 18).start(); spring(v.squash, 0, 12, 20).start(); };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        held = false; buzz();
        if (live2.current.on) spring(v.squash, 1, 30, 0).start();
        hold = setTimeout(() => { held = true; feel('sono', 2600); buzz(); }, 520);
      },
      onPanResponderMove: (_, g) => {
        if (Math.hypot(g.dx, g.dy) > 8) clearTimeout(hold);
        if (!live2.current.on) return;
        const max = live2.current.size * 0.3; const pull = (d: number) => max * Math.tanh(d / (max * 2));
        v.drag.setValue({ x: pull(g.dx), y: pull(g.dy) }); v.look.setValue({ x: Math.tanh(g.dx / 50) * 1.4, y: Math.tanh(g.dy / 50) * 1.4 });
      },
      onPanResponderRelease: (_, g) => { const far = Math.hypot(g.dx, g.dy); end(); if (!held) feel(far > 24 ? 'surpreso' : live2.current.mood === 'feliz' ? 'forca' : 'feliz', 1500); },
      onPanResponderTerminate: end,
    });
  }, [v]);

  const k = size / 120;
  const layer = { position: 'absolute', width: size, height: size } as const;
  const shift = (px: number, a: Animated.Value) => Animated.multiply(a, px * k);
  return <View ref={box} style={[{ width: size, height: size }, style]} accessible={!!label || play} accessibilityRole={play ? 'button' : label ? 'image' : undefined} accessibilityLabel={label ?? (play ? 'Pyre. Toque para brincar' : undefined)} aria-hidden={label || play ? undefined : true}>
    <Animated.View {...(play ? pan.panHandlers : null)} style={[{ width: size, height: size, transformOrigin: 'bottom', transform: [
      { translateX: v.drag.x }, { translateY: Animated.add(v.drag.y, v.breath.interpolate({ inputRange: [0, 1], outputRange: [0, -2.4 * k] })) },
      { rotate: v.tilt.interpolate({ inputRange: [-1, 1], outputRange: ['-9deg', '9deg'] }) },
      { scaleX: Animated.add(v.squash.interpolate({ inputRange: [0, 1], outputRange: [1, 1.13] }), v.breath.interpolate({ inputRange: [0, 1], outputRange: [0, -0.012] })) },
      { scaleY: Animated.add(v.squash.interpolate({ inputRange: [0, 1], outputRange: [1, 0.84] }), v.breath.interpolate({ inputRange: [0, 1], outputRange: [0, 0.022] })) },
    ] }, play && !native ? ({ cursor: 'grab', touchAction: 'none', userSelect: 'none' } as object) : null]}>
      <View style={layer}><Svg width={size} height={size} viewBox={BOX}><Defs>
        <RadialGradient id={`${id}g`} cx="0" cy="-16" r="70" gradientUnits="userSpaceOnUse"><Stop offset="0" stopColor="#363B43" /><Stop offset="0.6" stopColor="#1D2026" /><Stop offset="1" stopColor="#101216" /></RadialGradient>
      </Defs><Path d={HEAD} fill={`url(#${id}g)`} stroke="#5C6470" strokeWidth={1.2} /></Svg></View>
      <Animated.View style={[layer, { transform: [{ translateX: shift(2, v.look.x) }] }]}>
        <Svg width={size} height={size} viewBox={BOX}><Defs><ClipPath id={id}><Path d={HEAD} /></ClipPath></Defs><G clipPath={`url(#${id})`}><Path d={STRIPES} fill={BLUE} /></G></Svg>
      </Animated.View>
      <Animated.View style={[layer, { transform: [{ translateX: shift(9, v.look.x) }, { translateY: shift(7, v.look.y) }, { scaleY: now === 'feliz' || now === 'sono' ? 1 : v.blink }] }]}>
        <Svg width={size} height={size} viewBox={BOX}><Eyes mood={now} /></Svg>
      </Animated.View>
    </Animated.View>
  </View>;
}
