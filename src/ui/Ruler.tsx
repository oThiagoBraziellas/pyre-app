import React, { useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, TextInput, View } from 'react-native';
import { Muted, Txt } from './components';
import { colors, font } from './theme';

const W = 12; const STEP = 0.5; const show = (v: number) => String(v).replace('.', ',');
/** Régua de meio em meio: arrasta para escolher ou digita o número exato. Vazia, para em `start` sem escolher por ninguém. */
export function Ruler({ label, unit, value, min, max, start, onChange, onSubmit }: { label: string; unit: string; value: string; min: number; max: number; start: number; onChange: (v: string) => void; onSubmit?: () => void }) {
  const ref = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [half, setHalf] = useState(0);
  const mine = useRef(false); // o arraste mudou o valor: não rolar de volta
  const n = value ? Number(value.replace(',', '.')) : start;
  useEffect(() => {
    if (mine.current) { mine.current = false; return; }
    if (half && n >= min && n <= max) ref.current?.scrollTo({ x: Math.round(((n - min) / STEP) * W), animated: false });
  }, [n, half, min, max]);
  const dragging = useRef(false);
  // No computador a rolagem não aceita arraste: o mouse puxa a régua direto.
  const grab = useRef<{ x: number; at: number } | null>(null); const pos = useRef(0);
  const mouse = { onPointerDown: (e: { nativeEvent: PointerEvent }) => { dragging.current = true; if (e.nativeEvent.pointerType === 'mouse') grab.current = { x: e.nativeEvent.clientX, at: pos.current }; },
    onPointerMove: (e: { nativeEvent: PointerEvent }) => { if (grab.current) ref.current?.scrollTo({ x: grab.current.at - (e.nativeEvent.clientX - grab.current.x), animated: false }); },
    onPointerUp: () => { grab.current = null; }, onPointerLeave: () => { grab.current = null; } };
  return (
    <View>
        <TextInput accessibilityLabel={label} value={value} onChangeText={(t) => { dragging.current = false; onChange(t.replace(/[^\d.,]/g, '').slice(0, 5)); }} keyboardType="decimal-pad" selectTextOnFocus placeholder="0" placeholderTextColor={colors.textDim} onSubmitEditing={onSubmit}
          style={{ color: colors.text, fontFamily: font.bold, fontSize: 72, letterSpacing: -3, textAlign: 'center', width: '100%', padding: 0 }} />
      <Muted style={{ textAlign: 'center', marginBottom: 28 }}>{unit}</Muted>
      <View onLayout={(e) => setHalf(e.nativeEvent.layout.width / 2)} style={{ height: 84, cursor: 'grab', userSelect: 'none' } as object}>
        <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false} snapToInterval={W} decelerationRate="fast" scrollEventThrottle={32} aria-hidden
          onTouchStart={() => { dragging.current = true; }} onScrollBeginDrag={() => { dragging.current = true; }} {...({ onWheel: () => { dragging.current = true; }, ...(Platform.OS === 'web' ? mouse : null) } as object)}
          onScroll={(e) => {
            pos.current = e.nativeEvent.contentOffset.x;
            if (!dragging.current) return;
            const v = Math.min(max, Math.max(min, min + Math.round(e.nativeEvent.contentOffset.x / W) * STEP));
            if (show(v) !== value) { mine.current = true; onChange(show(v)); }
          }} contentContainerStyle={{ paddingHorizontal: Math.max(0, half - W / 2), alignItems: 'flex-end' }}>
          {Array.from({ length: (max - min) / STEP + 1 }, (_, i) => <View key={i} style={{ width: W, alignItems: 'center', height: 84, paddingBottom: 28, justifyContent: 'flex-end' }}>
            <View style={{ width: 2, borderRadius: 1, height: i % 10 === 0 ? 40 : i % 2 === 0 ? 28 : 16, backgroundColor: i % 10 === 0 ? colors.textMuted : colors.borderStrong }} />{i % 10 ? null : <Txt size={13} num color={colors.textMuted} style={{ position: 'absolute', bottom: 0, left: -18, width: 48, textAlign: 'center' }}>{min + i * STEP}</Txt>}</View>)}
        </ScrollView>
        <View pointerEvents="none" style={{ position: 'absolute', left: half - 2, top: 0, width: 4, height: 56, borderRadius: 2, backgroundColor: colors.accent }} />
      </View>
    </View>
  );
}
