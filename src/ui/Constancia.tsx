import React, { useState } from 'react';
import { View } from 'react-native';
import { constancia } from '@/engines/constancia';
import { progression } from '@/engines/progression';
import { useStore } from '@/state/store';
import { Bar, Button, Card, Chip, Gap, Icon, Muted, Row, Toggle, Txt } from './components';
import { colors } from './theme';

const areas = ['Treino', 'Estudos', 'Hábitos'];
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
        <View style={{ width: 84, alignItems: 'center' }}><Icon name={stage ? 'flame' : 'flame-outline'} size={40 + stage * 5} color={stage ? colors.accent : colors.textDim} /></View>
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
