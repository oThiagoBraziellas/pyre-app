import React, { useContext, useEffect, useRef, useState } from 'react';
import { Animated, Platform, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import Svg, { Circle } from 'react-native-svg';
import { Bar, Icon, Muted, Press, Row, Txt, type IconName } from './components';
import { Reduced, useTween } from './motion';
import { colors } from './theme';

/** Anel em segmentos (séries do treino) ou contínuo (descanso, foco). `value` vai de 0 a 1. */
export function Ring({ value, segments = 1, size = 240, stroke = 10, color = colors.accent, children }: {
  value: number; segments?: number; size?: number; stroke?: number; color?: string; children?: React.ReactNode;
}) {
  const target = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
  const tween = useTween(target, 500);
  const [shown, setShown] = useState(target);
  useEffect(() => { const l = tween.addListener((e) => setShown(e.value)); return () => tween.removeListener(l); }, [tween]);
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  const gap = segments > 1 ? Math.min(stroke * 1.9, (length / segments) * 0.4) : 0;
  const piece = length / segments - gap;
  const filled = shown * segments;
  const arc = (i: number, part: number, paint: string, key: string) => part > 0.001 && (
    <Circle key={key + i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={paint} strokeWidth={stroke} strokeLinecap="round"
      strokeDasharray={`${piece * part} ${length}`} strokeDashoffset={-(i * (piece + gap) + gap / 2)} />
  );
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        {Array.from({ length: segments }, (_, i) => arc(i, 1, colors.surface3, 'f'))}
        {Array.from({ length: segments }, (_, i) => arc(i, Math.min(1, Math.max(0, filled - i)), color, 'v'))}
      </Svg>
      {children}
    </View>
  );
}

export interface RingItem { icon: IconName; label: string; value: string; note?: string; part: number; to?: string }

/** Uma anilha: enche de baixo para cima e trava com um tranco quando fecha a meta. */
function Anilha({ item, height, delay }: { item: RingItem; height: number; delay: number }) {
  const reduced = useContext(Reduced);
  const part = Math.min(1, Math.max(0, Number.isFinite(item.part) ? item.part : 0));
  const full = part >= 1;
  const fill = useTween(part, 700 + delay);
  const drop = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  useEffect(() => {
    if (reduced) { drop.setValue(1); return; }
    drop.setValue(0);
    const a = Animated.spring(drop, { toValue: 1, delay, speed: 14, bounciness: 11, useNativeDriver: Platform.OS !== 'web' });
    a.start();
    return () => a.stop();
  }, [drop, delay, full, reduced]);
  return <Animated.View style={{ width: 38, height, borderRadius: 9, overflow: 'hidden', justifyContent: 'flex-end', alignItems: 'center', backgroundColor: colors.surface3, borderWidth: 2, borderColor: full ? colors.text : colors.borderStrong,
    transform: [{ translateY: drop.interpolate({ inputRange: [0, 1], outputRange: [-46, 0] }) }] }}>
    <Animated.View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }), backgroundColor: colors.accent }} />
    <View style={{ height: '100%', justifyContent: 'center' }}><Icon name={full ? 'checkmark-sharp' : item.icon} size={18} color={colors.text} /></View>
  </Animated.View>;
}

/** Resumo do dia ou da semana: cada meta é uma anilha carregada na barra. */
export function Barra({ items }: { items: RingItem[] }) {
  const {width, fontScale} = useWindowDimensions();
  if (items.length > 4 || width < 360 || fontScale > 1.18) {
    return <View style={{gap:4, backgroundColor:colors.surface,borderRadius:16,padding:12}}>
      {items.map(x => <Press key={x.label} disabled={!x.to} accessibilityRole={x.to ? 'button' : undefined}
        accessibilityLabel={[x.label,x.value,x.note].filter(Boolean).join(', ')}
        onPress={x.to ? () => router.push(x.to as never) : undefined} style={{minHeight:46, justifyContent:'center',gap:6}}>
        <Row style={{gap:8,flexWrap:'wrap'}}>
          <Icon name={x.icon} color={colors.accentSoft} size={17}/>
          <Txt weight="medium" style={{flexGrow:1}}>{x.label}</Txt>
          <Txt num weight="semibold">{x.value}</Txt>
          {x.note && <Muted num size={12}>{x.note}</Muted>}
        </Row>
        <Bar value={x.part} height={4} />
      </Press>)}
    </View>;
  }
  const left = Math.ceil(items.length / 2); const TALL = 104;
  const done = items.filter((x) => x.part >= 1).length;
  const size = (i: number) => { const fromCenter = i < left ? left - 1 - i : i - left; return TALL - fromCenter * 24; };
  const plate = (x: RingItem, i: number) => <Press key={x.label} box={{ flex: 1 }} disabled={!x.to} onPress={x.to ? () => router.push(x.to as never) : undefined} accessibilityRole={x.to ? 'button' : undefined}
    accessibilityLabel={`${x.label}: ${x.value}${x.note ? `, ${x.note}` : ''}`} style={{ alignItems: 'center' }}>
    <View style={{ height: TALL, justifyContent: 'center' }}><Anilha item={x} height={size(i)} delay={i * 90} /></View>
    <Txt size={20} weight="display" num center style={{ marginTop: 8 }}>{x.value}</Txt>
    <Muted size={12} center>{x.label}</Muted>
    {x.note ? <Muted size={11} num center>{x.note}</Muted> : null}
  </Press>;
  return <View>
    <View aria-hidden style={{ position: 'absolute', left: 0, right: 0, top: TALL / 2 - 4, height: 8, borderRadius: 4, backgroundColor: colors.borderStrong }} />
    <Row style={{ alignItems: 'flex-start' }}>
      {items.slice(0, left).map((x, i) => plate(x, i))}
      <View accessible accessibilityLabel={`${done} de ${items.length} metas fechadas`} style={{ width: 52, height: TALL, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ backgroundColor: colors.bg, paddingHorizontal: 5 }}><Txt size={24} weight="display" num>{done}<Txt size={16} weight="display" color={colors.textMuted}>/{items.length}</Txt></Txt></View>
      </View>
      {items.slice(left).map((x, i) => plate(x, i + left))}
    </Row>
  </View>;
}
