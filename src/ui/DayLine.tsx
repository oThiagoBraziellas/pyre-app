import React, { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';
import type { Block } from '@/engines/types';
import { cut } from './cut';
import { colors, font } from './theme';

const H = 46;
/** A linha do dia, assinatura do PYRE: o dia inteiro numa faixa, com o agora marcado. A lista logo abaixo diz o mesmo em texto. */
export function DayLine({ blocks, nowMin, currentId }: { blocks: Block[]; nowMin?: number; currentId?: string }) {
  const [w, setW] = useState(0);
  // Começa às 6h, ou antes se o dia começa antes.
  const from = Math.min(360, ...blocks.map((b) => Math.floor(b.start / 180) * 180), ...(nowMin === undefined ? [] : [Math.floor(nowMin / 180) * 180]));
  const x = (m: number) => ((Math.min(1440, Math.max(from, m)) - from) / (1440 - from)) * w;
  // Compromisso no fundo; o bloco de agora por cima de tudo.
  const rank = (b: Block) => b.id === currentId ? 2 : b.kind === 'evento' ? 0 : 1;
  const ticks = [from, ...[360, 720, 1080, 1440].filter((t) => t > from)];
  const paint = (b: Block) => b.id === currentId ? colors.accent : b.kind === 'evento' ? colors.surface2
    : b.status === 'feito' || b.status === 'pulado' || (nowMin !== undefined && b.start + b.durationMin <= nowMin) ? colors.track : colors.mark;
  return <View aria-hidden onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: H + 30 }}>
    {w > 0 ? <Svg width={w} height={H + 30}>
      {[...blocks].sort((a, b) => rank(a) - rank(b)).map((b) => {
        const at = Math.min(x(b.start), w - 12); return <Path key={b.id} d={cut(at, 9, Math.max(12, x(b.start + b.durationMin) - at - 1), H)} fill={paint(b)} />;
      })}
      {blocks.length ? null : <Path d={cut(0.5, 9, w - 1, H)} fill="none" stroke={colors.borderStrong} strokeDasharray="4 5" />}
      {nowMin === undefined ? null : <><Path d={`M${x(nowMin)} 5V${H + 13}`} stroke={colors.text} strokeWidth={2} /><Circle cx={Math.max(4, Math.min(w - 4, x(nowMin)))} cy={4} r={3.5} fill={colors.text} /></>}
      {ticks.map((t) => <SvgText key={t} x={x(t)} y={H + 27} fill={colors.textDim} fontSize={12} fontFamily={font.semibold} textAnchor={t === from ? 'start' : t === 1440 ? 'end' : 'middle'}>{`${t / 60}h`}</SvgText>)}
    </Svg> : null}
  </View>;
}
