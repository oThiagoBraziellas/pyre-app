import React, { useState } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { addDays, weekOf } from '@/state/time';
import type { Profile } from '@/state/models';
import { Muted, Row, Txt } from './components';
import { cut } from './cut';
import type { ArtKey } from './figure';
import { PyreFace } from './mascot';
import { colors } from './theme';

const BY_MUSCLE: Record<string, ArtKey> = { Ombro: 'desenvolvimento', Peito: 'supino', Bíceps: 'rosca-direta', Abdômen: 'canivete', Quadríceps: 'agachamento', Costas: 'barra-fixa', Tríceps: 'paralelas', Glúteos: 'elevacao-pelvica', Posterior: 'terra', Panturrilha: 'panturrilha', Antebraço: 'rosca-punho' };
/** A figura que representa a pessoa: o músculo que ela escolheu, o lugar e o tipo de treino. */
export const figureFor = (p: Pick<Profile, 'trainingType' | 'place'> & { priorityMuscles?: string[] }): ArtKey =>
  p.trainingType === 'corrida' ? 'corrida' : p.trainingType === 'esportes' ? 'salto-caixa' : BY_MUSCLE[p.priorityMuscles?.[0] ?? ''] ?? (p.place === 'casa' ? 'flexao' : 'agachamento');

/** Quem é a pessoa: o rosto do Pyre, o nome e três números. */
export function Carteira({ name, note, stats }: { name: string; note?: string; stats: [string, string][] }) {
  return <View style={{ gap: 18 }}>
    <Row style={{ gap: 14 }}><PyreFace mood="feliz" size={84} /><View style={{ flex: 1 }}><Txt size={28} weight="bold">{name}</Txt>{note ? <Muted>{note}</Muted> : null}</View></Row>
    {stats.length ? <Row style={{ alignItems: 'flex-start' }}>{stats.map(([label, value], i) => <View key={label} style={{ flex: 1, paddingLeft: i ? 14 : 0, paddingRight: 8, borderLeftWidth: i ? 1 : 0, borderColor: colors.borderStrong }}><Txt size={26} weight="bold" num>{value}</Txt><Muted size={13}>{label}</Muted></View>)}</Row> : null}
  </View>;
}

const WEEKS = 13;
/** Treze semanas em quadrados: quanto mais claro, mais áreas com registro no dia. Hoje é azul. */
export function Trimestre({ date, days }: { date: string; days: Map<string, number> }) {
  const [w, setW] = useState(0);
  const start = addDays(weekOf(date)[0], -7 * (WEEKS - 1)); const cell = w / WEEKS; const box = cell - 5;
  const all = Array.from({ length: WEEKS * 7 }, (_, i) => addDays(start, i)).filter((d) => d <= date);
  const used = all.filter((d) => days.get(d)).length;
  return <View accessible accessibilityRole="image" accessibilityLabel={`${used} de ${all.length} dias com registro nas últimas ${WEEKS} semanas`} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
    {w > 0 ? <Svg width={w} height={cell * 7}>{all.map((d, i) => { const n = days.get(d) ?? 0; return <Path key={d} d={cut(Math.floor(i / 7) * cell + 2.5, (i % 7) * cell + 2.5, box, box, box * 0.26)} fill={d === date ? colors.accent : n > 1 ? colors.mark : n ? colors.textDim : colors.surface3} />; })}</Svg> : null}
    <Row style={{ justifyContent: 'space-between', marginTop: 8 }}><Muted size={13}>dia sem registro</Muted><Muted size={13}>dia cheio</Muted></Row>
  </View>;
}
