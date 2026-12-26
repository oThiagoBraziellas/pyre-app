import React, { useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Platform, View, type ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path } from 'react-native-svg';
import { useStore } from '@/state/store';
import { Reduced } from '../motion';
import { colors } from '../theme';

export type Mood = 'normal' | 'forca' | 'feliz' | 'sono' | 'curioso' | 'pensando' | 'surpreso' | 'escuta';

// O Pyre é só a cabeça, sem corpo (decisão do Thiago, 26/12/2026): um tigre branco de listras azuis.
// Cada parte é uma camada própria. As camadas andam em velocidades diferentes e dão profundidade.
const native = Platform.OS !== 'web';
const BOX = '-60 -60 120 120';
const INK = colors.bg; const BLUE = colors.accent; const WHITE = colors.text;
const HEAD = 'M0 -40 C26 -40 47 -24 49 4 C51 32 30 48 0 48 C-30 48 -51 32 -49 4 C-47 -24 -26 -40 0 -40Z';
const EAR = 'M-17 14 C-20 -6 -12 -17 0 -17 C12 -17 20 -6 17 14Z';
const MOUTH: Record<Mood, string> = {
  normal: 'M-9 25 Q-4.5 31 0 25 Q4.5 31 9 25', curioso: 'M-6 27 Q0 31 7 25', pensando: 'M-6 28 H6', escuta: 'M-8 26 Q0 32 8 26',
  forca: 'M-10 29 Q0 22 10 29', sono: 'M-5 28 Q0 31 5 28', feliz: 'M-12 23 Q0 27 12 23 Q9 38 0 38 Q-9 38 -12 23Z', surpreso: 'M0 24 C6 24 6 35 0 35 C-6 35 -6 24 0 24Z',
};

const spring = (v: Animated.Value, toValue: number, speed = 16, bounciness = 12) => Animated.spring(v, { toValue, speed, bounciness, useNativeDriver: native });
const ease = (v: Animated.Value, toValue: number, duration: number) => Animated.timing(v, { toValue, duration, easing: Easing.inOut(Easing.quad), useNativeDriver: native });

function Eyes({ mood }: { mood: Mood }) {
  if (mood === 'feliz') return <Path d="M-29 4 Q-19 -9 -9 4 M9 4 Q19 -9 29 4" stroke={INK} strokeWidth={5} strokeLinecap="round" fill="none" />;
  if (mood === 'sono') return <Path d="M-29 1 Q-19 9 -9 1 M9 1 Q19 9 29 1" stroke={INK} strokeWidth={4.6} strokeLinecap="round" fill="none" />;
  const big = mood === 'surpreso' ? 1.22 : mood === 'forca' ? 0.9 : 1;
  return <>{[-19, 19].map((x) => { const k = big * (mood === 'curioso' && x < 0 ? 0.84 : 1); return <G key={x}>
    <Ellipse cx={x} cy={1} rx={9 * k} ry={11.5 * k} fill={INK} />
    <Circle cx={x + 3} cy={-3.5 * k} r={3.4 * k} fill={WHITE} /><Circle cx={x - 3} cy={5 * k} r={1.6 * k} fill={WHITE} />
  </G>; })}
    {mood === 'forca' ? <Path d="M-31 -15 L-10 -8 M31 -15 L10 -8" stroke={INK} strokeWidth={5} strokeLinecap="round" /> : null}
    {mood === 'pensando' || mood === 'curioso' ? <Path d="M9 -19 Q19 -25 29 -18" stroke={INK} strokeWidth={4} strokeLinecap="round" fill="none" /> : null}
  </>;
}

/**
 * Rosto do Pyre. Respira, pisca, mexe as orelhas e olha para o dedo ou o mouse.
 * Com `play`, reage: toque amassa e faz festa, arrastar estica e volta, segurar faz dormir no carinho.
 */
export function PyreFace({ size = 64, mood = 'normal', live = true, play = size >= 84, label, style }: { size?: number; mood?: Mood; live?: boolean; play?: boolean; label?: string; style?: ViewStyle }) {
  const id = useId().replace(/\W/g, '');
  const reduced = useContext(Reduced);
  const on = live && !reduced;
  const [react, setReact] = useState<Mood | null>(null);
  const now = react ?? mood;
  const v = useMemo(() => ({ breath: new Animated.Value(0), blink: new Animated.Value(1), earL: new Animated.Value(0), earR: new Animated.Value(0), squash: new Animated.Value(0), tilt: new Animated.Value(0), look: new Animated.ValueXY(), drag: new Animated.ValueXY() }), []);
  const box = useRef<React.ComponentRef<typeof View>>(null);
  const back = useRef<ReturnType<typeof setTimeout>>(undefined);
  const live2 = useRef({ mood, on, size }); live2.current = { mood, on, size };

  // Respirar, piscar e mexer a orelha em intervalos soltos: repetição exata parece robô.
  useEffect(() => {
    if (!on) { v.breath.setValue(0); v.blink.setValue(1); return; }
    let timers: ReturnType<typeof setTimeout>[] = [];
    const later = (run: () => void, ms: number) => { timers = [...timers.slice(-6), setTimeout(run, ms)]; };
    const pace = mood === 'sono' ? 2100 : mood === 'forca' ? 620 : 1300;
    const breath = Animated.loop(Animated.sequence([ease(v.breath, 1, pace), ease(v.breath, 0, pace)]));
    breath.start();
    const blink = () => { const shut = [ease(v.blink, 0.08, 70), ease(v.blink, 1, 110)]; Animated.sequence(Math.random() < 0.25 ? [...shut, ...[ease(v.blink, 0.08, 70), ease(v.blink, 1, 110)]] : shut).start(); later(blink, 1800 + Math.random() * 3600); };
    const ear = () => { const e = Math.random() < 0.5 ? v.earL : v.earR; Animated.sequence([ease(e, 1, 90), ease(e, -0.4, 90), spring(e, 0)]).start(); later(ear, 2600 + Math.random() * 5000); };
    // Sem ninguém por perto ele olha em volta sozinho.
    const glance = () => { spring(v.look.x, (Math.random() * 2 - 1) * 0.8, 6, 2).start(); spring(v.look.y, (Math.random() * 2 - 1) * 0.5, 6, 2).start(); later(glance, 2200 + Math.random() * 3200); };
    later(blink, 900 + Math.random() * 1500); later(ear, 1600); later(glance, 1200);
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
  const ear = (side: -1 | 1, t: Animated.Value) => <Animated.View style={[layer, { transformOrigin: `${size / 2 + side * 32 * k}px ${size / 2 - 26 * k}px`, transform: [{ translateX: shift(-2, v.look.x) }, { translateY: shift(-2, v.look.y) }, { rotate: t.interpolate({ inputRange: [-1, 1], outputRange: [`${side * -12}deg`, `${side * 16}deg`] }) }] }]}>
    <Svg width={size} height={size} viewBox={BOX}><G transform={`translate(${side * 33} -33) rotate(${side * 24})`}><Path d={EAR} fill={WHITE} stroke={INK} strokeWidth={3} /><Path d={EAR} fill={BLUE} transform="translate(0 4) scale(0.56)" /></G></Svg>
  </Animated.View>;
  return <View ref={box} style={[{ width: size, height: size }, style]} accessible={!!label || play} accessibilityRole={play ? 'button' : label ? 'image' : undefined} accessibilityLabel={label ?? (play ? 'Pyre. Toque para brincar' : undefined)} aria-hidden={label || play ? undefined : true}>
    <Animated.View {...(play ? pan.panHandlers : null)} style={[{ width: size, height: size, transformOrigin: 'bottom', transform: [
      { translateX: v.drag.x }, { translateY: Animated.add(v.drag.y, v.breath.interpolate({ inputRange: [0, 1], outputRange: [0, -2.4 * k] })) },
      { rotate: v.tilt.interpolate({ inputRange: [-1, 1], outputRange: ['-9deg', '9deg'] }) },
      { scaleX: Animated.add(v.squash.interpolate({ inputRange: [0, 1], outputRange: [1, 1.13] }), v.breath.interpolate({ inputRange: [0, 1], outputRange: [0, -0.012] })) },
      { scaleY: Animated.add(v.squash.interpolate({ inputRange: [0, 1], outputRange: [1, 0.84] }), v.breath.interpolate({ inputRange: [0, 1], outputRange: [0, 0.022] })) },
    ] }, play && !native ? ({ cursor: 'grab', touchAction: 'none', userSelect: 'none' } as object) : null]}>
      {ear(-1, v.earL)}{ear(1, v.earR)}
      <View style={layer}><Svg width={size} height={size} viewBox={BOX}><Path d={HEAD} fill={WHITE} stroke={INK} strokeWidth={3} /></Svg></View>
      <Animated.View style={[layer, { transform: [{ translateX: shift(2.4, v.look.x) }, { translateY: shift(2, v.look.y) }] }]}>
        <Svg width={size} height={size} viewBox={BOX}><Defs><ClipPath id={id}><Path d={HEAD} /></ClipPath></Defs>
          <G clipPath={`url(#${id})`} fill={BLUE}><Path d="M-5 -46 Q0 -44 5 -46 L2.4 -17 Q0 -13 -2.4 -17Z M-23 -44 L-14 -44 L-9.5 -23 Q-11 -19 -14 -22Z M23 -44 L14 -44 L9.5 -23 Q11 -19 14 -22Z M-56 6 L-37 13 Q-34 16 -38 17 L-56 15Z M56 6 L37 13 Q34 16 38 17 L56 15Z M-52 25 L-35 25 Q-31 27 -35 29 L-48 34Z M52 25 L35 25 Q31 27 35 29 L48 34Z" /></G>
        </Svg>
      </Animated.View>
      <Animated.View style={[layer, { transform: [{ translateX: shift(6, v.look.x) }, { translateY: shift(5, v.look.y) }] }]}>
        <Svg width={size} height={size} viewBox={BOX}>
          <Path d="M-5.5 14 Q0 11.5 5.5 14 Q4 20 0 20.5 Q-4 20 -5.5 14Z" fill={BLUE} />{now === 'feliz' || now === 'surpreso' ? null : <Path d="M0 20 V25" stroke={INK} strokeWidth={3} strokeLinecap="round" />}
          <Path d={MOUTH[now]} fill={now === 'feliz' || now === 'surpreso' ? INK : 'none'} stroke={INK} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
        <Animated.View style={[layer, { transform: [{ scaleY: now === 'feliz' || now === 'sono' ? 1 : v.blink }] }]}><Svg width={size} height={size} viewBox={BOX}><Eyes mood={now} /></Svg></Animated.View>
      </Animated.View>
    </Animated.View>
  </View>;
}
