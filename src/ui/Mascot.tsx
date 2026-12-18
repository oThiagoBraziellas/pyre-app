import React, { useId } from 'react';
import { Animated, Platform } from 'react-native';
import Svg, { Defs, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { Reduced, useTween } from './motion';
import { colors } from './theme';

// Inclinação, abertura e direção do olhar. A silhueta e as três marcas ficam intactas.
const expressions = {
  idle: [0, 1, 0], blink: [0, .12, 0], listening: [-6, 1, 4],
  thinking: [5, .83, -5], reading: [1, .8, 5], typing: [-2, .83, 2],
  speaking: [2, 1, 1], curious: [-5, 1.06, 3], focus: [0, .74, 0],
  happy: [-3, .86, 0], surprised: [0, 1.22, 0], celebration: [6, 1.1, 0],
  concerned: [4, .72, 1], confused: [-7, .85, -2], confirmation: [0, .9, 1],
  sleepy: [-5, .48, 0], sleeping: [4, .12, 0], waking: [3, .64, 1],
  waiting: [0, .96, -4], loading: [3, .82, 3], error: [-4, .67, -1],
  success: [3, 1.04, 0], offline: [0, .65, 0], encouragement: [-3, 1.08, 0],
  lowEnergy: [4, .58, 0], highEnergy: [-4, 1.15, 0],
} as const;

export type MascotState = keyof typeof expressions;

export function Mascot({ state = 'idle', size = 64 }: { state?: MascotState; size?: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [angle, openness, look] = expressions[state];
  const tilt = useTween(angle, 220, true);
  const reduced = React.useContext(Reduced);
  const blink = React.useRef(new Animated.Value(1)).current;
  const gaze = useTween(look, 180, true);
  React.useEffect(() => {
    if (reduced || state === 'sleeping') return;
    const pulse = (toValue: number, duration: number) =>
      Animated.timing(blink, { toValue, duration, useNativeDriver: Platform.OS !== 'web' });
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(state === 'thinking' ? 1800 : 3800), pulse(0.09, 80), pulse(1, 130),
    ]));
    loop.start();
    return () => { loop.stop(); blink.setValue(1); };
  }, [blink, reduced, state]);
  return (
    <Animated.View accessible={false} pointerEvents="none" style={{ width: size, height: size * 0.92,
      transform: [{ rotate: tilt.interpolate({ inputRange: [-7, 7], outputRange: ['-7deg', '7deg'] }) }] }}>
      <Svg width="100%" height="100%" viewBox="338 343 578 532">
        <Defs>
          <RadialGradient id={id + 'body'} cx="34%" cy="28%" rx="75%" ry="75%">
            <Stop offset="0" stopColor="#404145" />
            <Stop offset=".6" stopColor="#232427" />
            <Stop offset="1" stopColor="#09090A" />
          </RadialGradient>
          <LinearGradient id={id + 'rim'} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#A7AAB0" /><Stop offset="1" stopColor="#171719" />
          </LinearGradient>
          <LinearGradient id={id + 'stripe'} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#F33A40" /><Stop offset=".5" stopColor={colors.accent} /><Stop offset="1" stopColor={colors.bordeaux} />
          </LinearGradient>
        </Defs>
        <Path fill={`url(#${id}body)`} stroke={`url(#${id}rim)`} strokeWidth={3}
          d="M627 349C573 349 547 368 496 368C434 368 394 315 380 408C374 453 379 456 361 509C331 599 332 751 414 816C465 858 528 870 627 870C726 870 789 858 840 816C922 751 923 599 893 509C875 456 880 453 874 408C860 315 820 368 758 368C707 368 681 349 627 349Z" />
        <Path fill={`url(#${id}stripe)`} d="M495 368Q522 368 539 363Q567 365 594 475Q565 399 495 368ZM591 352Q627 346 663 352Q645 376 627 514Q609 376 591 352ZM759 368Q732 368 715 363Q687 365 660 475Q689 399 759 368Z" />
      </Svg>
      {[513, 704].map(x => <Animated.View key={x} style={{ position: 'absolute', backgroundColor: colors.text,
        left: size * (x - 338) / 578, top: size * (257 - 58 * openness) / 578, borderRadius: size * 18 / 578,
        width: size * 37 / 578, height: size * 116 * openness / 578,
        transform: [{ translateX: Animated.multiply(gaze, size * 3 / 578) }, { scaleY: blink }] }} />)}
    </Animated.View>
  );
}
