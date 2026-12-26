import React, { useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, TextInput, View } from 'react-native';
import { Muted, Row } from './components';
import { colors, font } from './theme';

const W = 12;
/** Régua: arrasta para escolher ou digita o número. */
export function Ruler({ label, unit, value, min, max, onChange }: { label: string; unit: string; value: string; min: number; max: number; onChange: (v: string) => void }) {
  const ref = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [half, setHalf] = useState(0);
  const mine = useRef(false); // o arraste mudou o valor: não rolar de volta
  const n = Number(value.replace(',', '.'));
  useEffect(() => {
    if (mine.current) { mine.current = false; return; }
    if (half && n >= min && n <= max) ref.current?.scrollTo({ x: Math.round((n - min) * W), animated: false });
  }, [n, half, min, max]);
  const dragging = useRef(false);
  // No computador a rolagem não aceita arraste: o mouse puxa a régua direto.
  const grab = useRef<{ x: number; at: number } | null>(null); const pos = useRef(0);
  const mouse = { onPointerDown: (e: { nativeEvent: PointerEvent }) => { dragging.current = true; if (e.nativeEvent.pointerType === 'mouse') grab.current = { x: e.nativeEvent.clientX, at: pos.current }; },
    onPointerMove: (e: { nativeEvent: PointerEvent }) => { if (grab.current) ref.current?.scrollTo({ x: grab.current.at - (e.nativeEvent.clientX - grab.current.x), animated: false }); },
    onPointerUp: () => { grab.current = null; }, onPointerLeave: () => { grab.current = null; } };
  return (
    <View>
      <Row style={{ justifyContent: 'center', gap: 8 }}>
        <TextInput accessibilityLabel={label} value={value} onChangeText={(t) => onChange(t.replace(/[^\d.,]/g, '').slice(0, 5))} keyboardType="decimal-pad" selectTextOnFocus
          style={{ color: colors.text, fontFamily: font.display, fontSize: 72, textAlign: 'right', width: 150, padding: 0 }} />
        <Muted size={22} style={{ width: 60 }}>{unit}</Muted>
      </Row>
      <View onLayout={(e) => setHalf(e.nativeEvent.layout.width / 2)} style={{ height: 62, cursor: 'grab', userSelect: 'none' } as object}>
        <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false} snapToInterval={W} decelerationRate="fast" scrollEventThrottle={32} aria-hidden
          onTouchStart={() => { dragging.current = true; }} onScrollBeginDrag={() => { dragging.current = true; }} {...({ onWheel: () => { dragging.current = true; }, ...(Platform.OS === 'web' ? mouse : null) } as object)}
          onScroll={(e) => {
            pos.current = e.nativeEvent.contentOffset.x;
            if (!dragging.current) return;
            const v = Math.min(max, Math.max(min, min + Math.round(e.nativeEvent.contentOffset.x / W)));
            if (String(v) !== value) { mine.current = true; onChange(String(v)); }
          }} contentContainerStyle={{ paddingHorizontal: Math.max(0, half - W / 2), alignItems: 'flex-end' }}>
          {Array.from({ length: max - min + 1 }, (_, i) => <View key={i} style={{ width: W, alignItems: 'center', height: 48, justifyContent: 'flex-end' }}>
            <View style={{ width: 2, borderRadius: 1, height: (min + i) % 10 === 0 ? 40 : (min + i) % 5 === 0 ? 28 : 16, backgroundColor: (min + i) % 10 === 0 ? colors.textMuted : colors.borderStrong }} /></View>)}
        </ScrollView>
        <View pointerEvents="none" style={{ position: 'absolute', left: half - 2, bottom: 0, width: 4, height: 56, borderRadius: 2, backgroundColor: colors.accent }} />
      </View>
    </View>
  );
}
