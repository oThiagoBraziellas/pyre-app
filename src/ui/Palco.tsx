import React, { useContext, useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, useWindowDimensions, View, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Txt } from './components';
import { Figure, type ArtKey } from './figure';
import { Reduced, useLoop } from './motion';
import { colors, radius } from './theme';

const native = Platform.OS !== 'web';

/** Anilha ao fundo, girando devagar. */
function Plate({ size }: { size: number }) {
  const spin = useLoop(16000);
  return <Animated.View aria-hidden pointerEvents="none" style={{ position: 'absolute', right: -size * 0.24, top: '50%', marginTop: -size / 2, width: size, height: size, transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '160deg'] }) }] }}>
    <Svg width={size} height={size} viewBox="0 0 200 200" opacity={0.22}>
      <Circle cx={100} cy={100} r={96} fill="none" stroke="#fff" strokeWidth={3} /><Circle cx={100} cy={100} r={80} fill="none" stroke="#fff" strokeWidth={3} /><Circle cx={100} cy={100} r={22} fill="none" stroke="#fff" strokeWidth={3} />
      {[0, 120, 240].map((a) => <Path key={a} d="M78 34 Q100 26 122 34 L116 62 Q100 56 84 62Z" fill="none" stroke="#fff" strokeWidth={3} strokeLinejoin="round" transform={`rotate(${a} 100 100)`} />)}
    </Svg>
  </Animated.View>;
}

/** A figura em ação. Tocar nela acelera o movimento e dá um pulo. */
export function Ator({ move, size, speed = 0.8, color, label = 'Figura animada. Toque para acelerar' }: { move: ArtKey; size: number; speed?: number; color?: string; label?: string }) {
  const reduced = useContext(Reduced);
  const [fast, setFast] = useState(false);
  const t = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  const hop = useRef(new Animated.Value(0)).current;
  useEffect(() => { // cada troca de cena entra pela direita
    if (reduced) { hop.stopAnimation(); hop.setValue(0); t.setValue(1); return; }
    t.setValue(0);
    const a = Animated.spring(t, { toValue: 1, speed: 18, bounciness: 5, useNativeDriver: native });
    a.start();
    return () => a.stop();
  }, [move, reduced, t, hop]);
  useEffect(() => { if (!fast) return; const id = setTimeout(() => setFast(false), 1500); return () => clearTimeout(id); }, [fast]);
  const poke = () => {
    if (reduced) return;
    setFast(true); hop.setValue(1);
    Animated.spring(hop, { toValue: 0, speed: 12, bounciness: 18, useNativeDriver: native }).start();
  };
  return <Pressable disabled={reduced} accessible={!reduced} onPress={poke} accessibilityLabel={reduced ? undefined : label} accessibilityRole={reduced ? undefined : 'button'} style={{ width: size, height: size }}>
    <Animated.View style={{ opacity: t, transform: [{ translateX: t.interpolate({ inputRange: [0, 1], outputRange: [size * 0.22, 0] }) }, { translateY: hop.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.12] }) }] }}>
      <Figure move={move} size={size} speed={fast ? 2.6 : speed} color={color} />
    </Animated.View>
  </Pressable>;
}

/** O palco: painel azul com a figura em ação e o texto à esquerda. É a assinatura visual do app. */
export function Palco({ move, title, note, art = 148, titleSize = 34, lift = 28, children, bottom, style, still }: { /** dentro de um cartão que já é botão: a figura não recebe toque */ still?: boolean; /** quanto a figura sobe ao lado do cabeçalho; 0 quando há botão à direita */ lift?: number; move: ArtKey; title?: string; note?: string; art?: number; titleSize?: number; children?: React.ReactNode; bottom?: React.ReactNode; style?: ViewStyle }) {
  const { width: full, fontScale } = useWindowDimensions();
  // Letra grande vale por tela estreita: o texto fica com a largura toda e a figura sai.
  const width = full / Math.max(1, fontScale); const alone = width < 290;
  const actor = width < 360 ? Math.round(art * 0.78) : art;
  // Palavra nunca quebra no meio: a fonte condensada ocupa cerca de meio corpo por letra.
  const room = Math.min(width, 560) - 78 - (alone ? 0 : actor); const longest = Math.max(1, ...(title ?? '').split(/\s+/).map((w) => w.length));
  const size = Math.max(18, Math.min(titleSize, Math.floor(room / (longest * 0.52))));
  return <View style={{ backgroundColor: colors.accent, borderRadius: radius.lg, overflow: 'hidden', paddingHorizontal: 16, paddingTop: 6, paddingBottom: 14, ...style }}>
    <Plate size={art * 1.7} />
    {children}
    {/* Sobe por cima do cabeçalho: sem isto o texto engole o toque na metade de baixo do "Voltar". */}
    <View pointerEvents="box-none" style={{ flexDirection: 'row', alignItems: 'flex-end', minHeight: alone ? 0 : actor, marginTop: children ? (width < 360 ? 0 : -lift) : 6 }}>
      <View pointerEvents="none" style={{ flex: 1, paddingRight: 6, gap: 4 }}>
        {title ? <Txt size={size} weight="display" color={colors.onPrimary} accessibilityRole="header">{title}</Txt> : null}
        {note ? <Txt size={14} weight="medium" color={colors.onPrimary} num>{note}</Txt> : null}
      </View>
      {alone ? null : still ? <Figure move={move} size={actor} speed={0.8} color={colors.onPrimary} /> : <Ator move={move} size={actor} color={colors.onPrimary} />}
    </View>
    {bottom}
  </View>;
}
