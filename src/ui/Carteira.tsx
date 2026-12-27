import React from 'react';
import { Pressable, View } from 'react-native';
import type { Profile } from '@/state/models';
import { Row, Txt, Wordmark } from './components';
import { Figure, type ArtKey } from './figure';
import { colors, radius } from './theme';

const BY_MUSCLE: Record<string, ArtKey> = { Ombro: 'desenvolvimento', Peito: 'supino', Bíceps: 'rosca-direta', Abdômen: 'canivete', Quadríceps: 'agachamento', Costas: 'barra-fixa', Tríceps: 'paralelas', Glúteos: 'elevacao-pelvica', Posterior: 'terra', Panturrilha: 'panturrilha', Antebraço: 'rosca-punho' };
/** A figura que representa a pessoa: o músculo que ela escolheu, o lugar e o tipo de treino. */
export const figureFor = (p: Pick<Profile, 'trainingType' | 'place'> & { priorityMuscles?: string[] }): ArtKey =>
  p.trainingType === 'corrida' ? 'corrida' : p.trainingType === 'esportes' ? 'salto-caixa' : BY_MUSCLE[p.priorityMuscles?.[0] ?? ''] ?? (p.place === 'casa' ? 'flexao' : 'agachamento');

export function Carteira({ name, move, days, stats, onPress }: { name: string; move: ArtKey; days: number[]; stats: [string, string][]; onPress?: () => void }) {
  return <Pressable disabled={!onPress} accessibilityRole={onPress?'button':undefined} onPress={onPress} style={{backgroundColor:colors.accent,borderRadius:radius.sheet,padding:18,gap:16}}>
    <Wordmark/>
    <Row style={{gap:8}}>
      <Txt size={name.length>9?24:32} weight="bold" style={{flex:1}}>{name}</Txt>
      <Figure move={move} size={128} speed={0}/>
    </Row>
      {days.length ? <Row style={{ gap: 5, marginTop: 0 }}>{[1, 2, 3, 4, 5, 6, 0].map((d, i) => { const on = days.includes(d); return <View key={d} style={{ flex: 1, height: 30, borderRadius: 7, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.onPrimary, backgroundColor: on ? colors.onPrimary : 'transparent' }}><Txt size={14} weight="bold" color={on ? colors.onLight : colors.onPrimary}>{'STQQSSD'[i]}</Txt></View>; })}</Row> : null}
      <Row style={{ gap: 14, marginTop: 0, alignItems: 'flex-start' }}>{stats.map(([label, value]) => <View key={label} style={{ flex: 1 }}><Txt size={20} weight="bold" color={colors.onPrimary}>{value}</Txt><Txt size={12} weight="medium" color={colors.onPrimary}>{label}</Txt></View>)}</Row>
  </Pressable>;
}
