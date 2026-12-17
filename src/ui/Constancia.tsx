import React, { useId, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { constancia } from '@/engines/constancia';
import { progression } from '@/engines/progression';
import { useStore } from '@/state/store';
import { Bar, Button, Card, Chip, Gap, Muted, Row, Toggle, Txt } from './components';
import { colors } from './theme';

const areas = ['Treino', 'Estudos', 'Hábitos'];
const sparks = [[78, 24], [14, 46], [56, 12], [87, 57], [27, 21], [74, 9]];

function Flame({ stage }: { stage: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const size = 53 + stage * 5;
  return <View style={{ width: 94, height: 94, alignItems: 'center', justifyContent: 'center' }}>
    <Svg width={size} height={size} viewBox="0 0 100 108" accessible={false}>
      <Defs>
        <LinearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0" stopColor="#FFAA77" />
          <Stop offset="1" stopColor="#FF2412" />
        </LinearGradient>
        <LinearGradient id={id + 'core'} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0.35" stopColor={colors.text} />
          <Stop offset="1" stopColor="#FFB19A" />
        </LinearGradient>
      </Defs>
      {sparks.slice(0, Math.max(0, stage - 2)).map(([x,y]) =>
        <Circle key={x} cx={x} cy={y} r={1.7} fill="#FFAD68" />)}
      <Path d="M43 7 C43 22 14 40 14 66 C14 88 29 102 50 102 C83 102 98 65 74 40 C71 56 59 52 59 39 C59 23 55 14 43 7Z"
        fill={stage ? 'url(#' + id + ')' : colors.surface3} stroke={stage ? '#FF8660' : colors.textDim} strokeWidth={2} />
      {stage >= 4 && <Circle cx={51} cy={70} r={17 + stage} fill="#FFBF66" opacity={0.13 + stage * 0.035} />}
      {!!stage && <Path d="M47 46 C43 54 33 57 33 69 C33 92 68 92 68 63 C59 69 52 66 47 46Z"
        fill={'url(#' + id + 'core)'} opacity={0.6 + stage * 0.05} />}
    </Svg>
  </View>;
}

export function Constancia({ date, entries }: { date: string; entries: string[][] }) {
  const settings = useStore(s => s.data.settings.main);
  const schedule = useStore(s => s.data.profile.me?.trainingDays);
  const put = useStore(s => s.put);
  const [area, setArea] = useState(0);
  if (!settings) return null;
  const { enabled = false, pauses = [] } = settings.constancia ?? {};
  const paused = pauses.length > 0 && !pauses[pauses.length - 1].until;
  const togglePause = () => {
    const updated = paused
      ? pauses.map((p,i) => i === pauses.length - 1 ? { ...p, until: date } : p)
      : [...pauses, { from: date }];
    put('settings', { ...settings, constancia: { enabled, pauses: updated } });
  };
  const current = entries.map(dates => enabled ? dates.filter(d => d <= date) : []);
  const { days, stage, next } = constancia(current[area], date, pauses, area === 0 ? schedule : undefined);
  const { xp, level, next: nextLevel, byArea } = progression(current);
  return <Card>
    <Row style={{ gap: 12 }}>
      <Txt size={19} weight="bold" style={{ flex: 1 }}>Constância</Txt>
      <Toggle label="Mostrar sequências e pontos" value={enabled}
        onChange={value => put('settings', { ...settings, constancia: { enabled: value, pauses } })} />
    </Row>
    <Gap h={12} />
    {!enabled ? <Muted>Ative para acompanhar suas sequências e pontos. Você pode ocultá-los a qualquer momento.</Muted> : <>
      <Row style={{ flexWrap: 'wrap', gap: 6 }}>
        {areas.map((label,i) => <Chip key={label} label={label} active={area === i} onPress={() => setArea(i)} />)}
      </Row>
      <Gap />
      <Row style={{ gap: 12 }}>
        <Flame stage={stage} />
        <View style={{ flex: 1 }}>
          <Muted>{paused ? 'Em pausa' : 'Sequência de ' + areas[area].toLowerCase()}</Muted>
          <Txt size={32} num weight="bold">{days} {days === 1 ? 'dia' : 'dias'}</Txt>
          <Muted size={13}>{next ? 'Próximo marco · ' + next + (next === 1 ? ' dia' : ' dias') : 'Um ano de constância'}</Muted>
        </View>
      </Row>
      <Gap h={10} />
      <Muted size={13}>{['Um treino concluído por dia. Descansos programados mantêm a sequência.', 'Um dia conta quando você registra minutos de estudo.', 'Concluir um ou mais hábitos conta como um dia.'][area]} Pausas preservam a sequência nas três áreas.</Muted>
      <Gap />
      <Button small variant="outline" title={paused ? 'Retomar sequências' : 'Pausar sequências'} onPress={togglePause} />
      <Gap h={20} />
      <Row><Txt weight="bold" style={{ flex: 1 }}>{level}</Txt><Txt num>{xp} XP</Txt></Row>
      <Gap h={8} /><Bar value={nextLevel ? xp % 100 / 100 : 1} />
      <Gap h={8} /><Muted size={13}>10 XP por dia em cada área com registro. {areas[area]} soma {byArea[area]} XP.</Muted>
    </>}
  </Card>;
}
