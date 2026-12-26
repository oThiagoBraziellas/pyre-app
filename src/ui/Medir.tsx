import React, { useRef } from 'react';
import { PanResponder, TextInput, useWindowDimensions, View } from 'react-native';
import Svg, { G, Line, Path } from 'react-native-svg';
import { Note } from './Caneta';
import { Muted, Row, Txt } from './components';
import { Ruler } from './Ruler';
import { colors, font } from './theme';

const W = 310;
const BODY = 'M0.5 -99 C-7 -100 -9 -92 -7.5 -87 C-6 -82 5 -81 7 -87 C9 -93 7 -99 -1 -99 M-2.5 -82 V-79 M2.5 -82 V-79 M-6 -79 C-9 -79 -11 -78 -11.5 -75 L-8.6 -66 L-8.2 -46 L8.4 -46.5 L8.6 -66 L11.4 -75 C11 -78 9 -79 6 -79 C3 -74 -3 -74 -6 -79 M-11.5 -75 C-15 -66 -16 -56 -14.6 -45 M11.4 -75 C15 -66 16.4 -56 15 -45 M-6 -27 C-6.6 -18 -6 -9 -6 -2 L-11.5 -0.6 M6 -27 C6.6 -18 6 -9 6 -2 L11.8 -0.6';
const SHORTS = 'M-8.4 -46 L-10 -27 L-1.4 -26.6 L0 -37 L1.6 -26.6 L10 -27.4 L8.6 -46Z';

/** Altura marcada no batente da porta, como em casa: arrasta ou digita. */
export function DoorHeight({ value, min, max, onChange }: { value: string; min: number; max: number; onChange: (v: string) => void }) {
  // Em tela baixa o desenho encolhe para caber inteiro.
  const H = Math.round(Math.min(250, Math.max(150, useWindowDimensions().height - 500))); const PX = H / 240; // px por cm
  const typed = Number(value.replace(',', '.'));
  const n = Math.min(max, Math.max(min, typed || min));
  const live = useRef({ n, onChange }); live.current = { n, onChange };
  const from = useRef(n);
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => { from.current = live.current.n; },
    onPanResponderMove: (_, g) => { const v = Math.round(Math.min(max, Math.max(min, from.current - g.dy / 2.4))); if (v !== live.current.n) live.current.onChange(String(v)); },
  })).current;
  const y = (cm: number) => H - cm * PX; const s = (n * PX) / 100; const top = y(n);
  const ticks = Array.from({ length: Math.floor((max - 100) / 10) + 1 }, (_, i) => 100 + i * 10);
  return <View style={{ alignItems: 'center' }}>
    <Row style={{ justifyContent: 'center', gap: 6 }}>
      <TextInput accessibilityLabel="Altura" value={value} onChangeText={(t) => onChange(t.replace(/\D/g, '').slice(0, 3))} keyboardType="number-pad" selectTextOnFocus
        style={{ color: colors.text, fontFamily: font.bold, fontSize: 56, textAlign: 'right', width: 120, padding: 0 }} /><Muted size={22} style={{ width: 44 }}>cm</Muted>
    </Row>
    <View {...pan.panHandlers} aria-hidden style={{ width: W, height: H + 8, touchAction: 'none', cursor: 'ns-resize', userSelect: 'none' } as object}>
      <Svg width={W} height={H + 8} pointerEvents="none">
        {/* batente */}
        <Path d={`M232 ${H} C231 170 233 80 231 2 M252 ${H} C253 160 251 90 253 4 M231 2 C238 1 246 4 253 4`} stroke={colors.text} strokeWidth={2.4} strokeLinecap="round" fill="none" />
        <Path d={`M4 ${H + 1} C80 ${H - 1} 210 ${H + 3} ${W - 4} ${H}`} stroke={colors.text} strokeWidth={2.4} strokeLinecap="round" fill="none" />
        {ticks.map((c) => <Line key={c} x1={232} x2={c % 50 ? 239 : 246} y1={y(c)} y2={y(c) + (c % 20 ? 0.8 : -0.8)} stroke={c % 50 ? colors.textDim : colors.text} strokeWidth={1.8} strokeLinecap="round" />)}
        <G transform={`translate(112 ${H}) scale(${s})`}><Path d={SHORTS} fill={colors.accent} stroke={colors.accent} strokeWidth={2 / s} strokeLinejoin="round" /><Path d={BODY} fill="none" stroke={colors.text} strokeWidth={2.6 / s} strokeLinecap="round" strokeLinejoin="round" /></G>
        <Path d={`M96 ${top - 1} C140 ${top - 3} 190 ${top + 1} 256 ${top - 2}`} stroke={colors.accent} strokeWidth={3} strokeLinecap="round" fill="none" />
      </Svg>
      {[150, 200].map((c) => <Txt key={c} size={12} color={colors.textMuted} style={{ position: 'absolute', left: 262, top: y(c) - 9 }}>{c}</Txt>)}
    </View>
    <Note arrow="cima" delay={500} color={colors.textMuted} style={{ marginTop: 2 }}>arrasta pra cima ou pra baixo</Note>
  </View>;
}

/** Balança de farmácia: o cursor corre no braço graduado. */
export function BeamScale({ label, value, min, max, onChange, note }: { label: string; value: string; min: number; max: number; onChange: (v: string) => void; note?: string }) {
  return <View>
    <Ruler label={label} unit="kg" value={value} min={min} max={max} onChange={onChange} />
    <View style={{ alignItems: 'center', marginTop: 2 }} aria-hidden>
      <Svg width={300} height={128} viewBox="0 0 300 128">
        <Path d="M4 6 C90 3 210 8 296 5 M5 16 C100 14 200 18 295 15 M4 6 L5 16 M296 5 L295 15" stroke={colors.text} strokeWidth={2.4} strokeLinecap="round" fill="none" />
        <Path d="M150 16 L139 32 L161 32.6Z" fill={colors.accent} stroke={colors.accent} strokeWidth={3} strokeLinejoin="round" />
        <Path d="M145 34 C144 60 146 82 144 104 M155 34 C156 60 154 84 156 104 M96 106 C120 103 180 104 205 106 C211 107 212 121 206 122 C170 125 130 124 95 122 C88 121 89 107 96 106 M98 113 C130 111 175 112 203 113" stroke={colors.text} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Svg>
    </View>
    {note ? <Note delay={0} style={{ marginTop: 8 }}>{note}</Note> : null}
  </View>;
}
