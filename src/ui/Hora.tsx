import React, { useEffect, useRef } from 'react';
import { Pressable, View } from 'react-native';
import { hm, parseHM } from '@/state/time';
import { Icon, Row, Txt, useTapFeedback } from './components';
import { colors, radius } from './theme';

/** Horário por botões, de 15 em 15 minutos. Segurar corre. Sem teclado, não existe horário inválido. */
export function Hora({ label, value, onChange, step = 15 }: { label: string; value: string; onChange: (v: string) => void; step?: number }) {
  const tap = useTapFeedback();
  const live = useRef({ value, onChange }); live.current = { value, onChange };
  const run = useRef<ReturnType<typeof setInterval>>(undefined);
  const stop = () => clearInterval(run.current);
  useEffect(() => stop, []);
  const move = (d: number) => {
    const now = parseHM(live.current.value) ?? 0;
    const next = d > 0 ? Math.floor(now / step) * step + step : Math.ceil(now / step) * step - step;
    const text = hm((next + 1440) % 1440);
    live.current.value = text; live.current.onChange(text); tap();
  };
  const btn = (d: -1 | 1) => <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${d < 0 ? 'mais cedo' : 'mais tarde'}`} onPress={() => move(d)} delayLongPress={320}
    onLongPress={() => { stop(); run.current = setInterval(() => move(d), 90); }} onPressOut={stop}
    style={({ pressed }) => ({ width: 48, height: 52, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? colors.accent : colors.surface3 })}><Icon name={d < 0 ? 'remove' : 'add'} size={22} /></Pressable>;
  return <Row style={{ gap: 6, minHeight: 72, paddingLeft: 16, paddingRight: 10, borderRadius: radius.md, backgroundColor: colors.surface2 }}>
    <Txt size={16} weight="semibold" style={{ flex: 1 }}>{label}</Txt>
    {btn(-1)}
    <View accessible accessibilityLabel={`${label}: ${value}`} accessibilityLiveRegion="polite" style={{ width: 84 }}><Txt size={34} weight="display" num center>{value}</Txt></View>
    {btn(1)}
  </Row>;
}
