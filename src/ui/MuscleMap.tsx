import React from 'react';
import { Platform, View } from 'react-native';
import { Chip, Muted, Row, Txt } from './components';
import Svg, { G, Path } from 'react-native-svg';
import { addDays } from '@/state/time';
import { colors } from './theme';


export const MUSCLES = ['Ombro', 'Peito', 'Bíceps', 'Abdômen', 'Quadríceps', 'Costas', 'Tríceps', 'Glúteos', 'Posterior', 'Panturrilha'] as const;
export type Muscle = (typeof MUSCLES)[number];

// Cada traçado representa um lado do corpo, espelhado no eixo central.
type Region = [Muscle, string];
const shoulder: Region = ['Ombro', 'M49 48 Q33 47 33 69 Q47 65 49 48Z'];
const front: Region[] = [
  shoulder,
  ['Peito', 'M69 50 Q50 44 45 63 Q55 75 69 67Z'],
  ['Bíceps', 'M42 66 Q29 69 31 92 Q44 84 42 66Z'],
  ['Abdômen', 'M69 72 L59 73 L59 82 H69Z M69 84 H59 L60 93 H69Z M69 95 H60 Q60 110 69 116Z'],
  ['Quadríceps', 'M46 119 Q41 149 56 174 Q62 146 46 119Z M51 122 Q63 148 60 173 Q69 169 68 139Z'],
];
const back: Region[] = [
  shoulder,
  ['Costas', 'M69 36 L51 47 L69 73Z M47 53 Q50 68 68 77 L57 99 Q42 76 47 53Z'],
  ['Tríceps', 'M43 65 Q29 70 32 92 L37 81 L39 87 Q45 78 43 65Z'],
  ['Glúteos', 'M69 115 Q47 100 46 133 Q53 144 69 135Z'],
  ['Posterior', 'M47 137 Q47 158 57 176 L60 144Z M62 143 L61 174 Q69 159 68 139Z'],
  ['Panturrilha', 'M56 186 Q49 208 61 220 L60 194 L65 211 Q69 199 56 186Z'],
];

function Body({ regions, selected, onToggle, fills }: { regions: Region[]; selected?: string[]; onToggle?: (m: Muscle) => void; fills?: Record<string, string> }) {
  return (
    <Svg width="48%" height={232} viewBox="0 0 140 260">
      {[false, true].map(mirror => (
        <G key={String(mirror)} transform={mirror ? 'translate(140 0) scale(-1 1)' : undefined}>
          <Path fill="#242426" stroke="#555559" strokeWidth={0.8}
            d="M70 6 Q52 6 59 28 L62 32 L61 39 L40 48 Q30 51 31 68 L26 91 Q19 100 17 121 L10 132 L12 144 L20 138 L23 123 L35 105 L39 91 L46 75 Q54 93 46 111 Q39 131 51 171 L52 185 Q48 201 57 224 L57 236 L48 247 Q48 252 65 249 L65 230 L67 201 L65 181 L70 137" />
          <Path stroke="#48484b" strokeWidth={1} fill="none" d="M30 95 L21 119 M50 81 L56 94 L54 106 M54 180 L61 183 M62 33 L70 38" />
          {regions.map(([name, path]) => (
            <Path key={name} d={path} {...(!onToggle ? {} : Platform.OS === 'web' ? { onClick: () => onToggle(name) } : { onPress: () => onToggle(name) })}
              fill={fills?.[name] ?? (selected?.includes(name) ? colors.accent : colors.track)} stroke="#151515" strokeWidth={0.7} />
          ))}
        </G>
      ))}
    </Svg>
  );
}

export function MuscleMap({ selected, onToggle }: { selected: string[]; onToggle: (m: Muscle) => void }) {
  return (
    <View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-around' }} accessibilityLabel="Mapa muscular, frente e costas">
        <Body onToggle={onToggle} regions={front} selected={selected} />
        <Body onToggle={onToggle} regions={back} selected={selected} />
      </View>
      {/* seleção pelos chips: acessível e igual em todas as plataformas */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 12 }}>
        {MUSCLES.map((m) => <Chip key={m} label={m} active={selected.includes(m)} onPress={() => onToggle(m)} />)}
      </View>
    </View>
  );
}


export function MuscleHistory({ latest, today }: { latest: Record<string, string>; today: string }) {
  const groups = MUSCLES.filter(m => latest[m]).sort((a,b) => latest[b].localeCompare(latest[a]));
  if (!groups.length) return <Muted>Conclua séries de musculação para ver os grupos trabalhados.</Muted>;
  const yesterday = addDays(today, -1);
  const fills = Object.fromEntries(groups.map(m => [m, latest[m] === today ? colors.accent : latest[m] === yesterday ? colors.text : colors.textDim]));
  return <>
    <Row style={{ justifyContent: 'space-around' }} accessible={false}>
      <Body regions={front} fills={fills} /><Body regions={back} fills={fills} />
    </Row>
    {groups.map(m => <Row key={m} style={{ gap: 10, paddingVertical: 6 }}>
      <View style={{ width: 10, height: 10, backgroundColor: fills[m], borderRadius: 5 }} />
      <Txt style={{ flex: 1 }}>{m}</Txt>
      <Muted num>{latest[m] === today ? 'Hoje' : latest[m] === yesterday ? 'Ontem' : latest[m].split('-').reverse().join('/')}</Muted>
    </Row>)}
    <Muted size={13}>O mapa mostra a última sessão registrada por grupo. A recuperação varia de pessoa para pessoa.</Muted>
  </>;
}
