import React, { useState } from 'react';
import { View } from 'react-native';
import { useList } from '@/state/store';
import { addDays, fmtInt } from '@/state/time';
import { progression } from '@/engines/progression';
import { Hub, LinkRow } from '@/ui/layout/Hub';
import { useNow } from '@/ui/hooks';
import { Bar, Card, Chip, Gap, Muted, Row, Section, Txt } from '@/ui/components';
import { colors } from '@/ui/theme';

export default function Evolucao() {
  const { date } = useNow();
  const [days, setDays] = useState(7);
  const sessions = useList('sessions').filter(s => s.endedAt);
  const studies = useList('study_sessions').filter(s => s.minutes > 0);
  const nights = useList('sleep').filter(s => s.minutes > 0);
  const habits = useList('routines').filter(r => r.kind === 'habit').flatMap(r => r.done);
  const areas = ['Treino', 'Estudos', 'Hábitos'];
  const { xp, level, next, byArea } = progression([sessions.map(s => s.date), studies.map(s => s.date), habits]);
  function totals(end: string) {
    const from = addDays(end, 1 - days);
    const inside = (d: string) => d >= from && d <= end;
    const sleep = nights.filter(s => inside(s.date));
    const workouts = sessions.filter(s => inside(s.date));
    return [
      workouts.length,
      workouts.reduce((v,s) => v + (s.metrics?.volumeKg ?? 0), 0),
      studies.filter(s => inside(s.date)).reduce((v,s) => v + s.minutes, 0),
      new Set(habits.filter(inside)).size,
      sleep.length ? Math.round(sleep.reduce((v,s) => v + s.minutes, 0) / sleep.length) : null,
    ];
  }
  const values = totals(date);
  const before = totals(addDays(date, -days));
  return <Hub title="Evolução" main={<>
    <Row style={{ flexWrap: 'wrap', gap: 6 }}>
      {[1,7,30,90,180,365].map(n => <Chip key={n} label={n === 1 ? 'Hoje' : n + 'd'} active={n === days} onPress={() => setDays(n)} />)}
    </Row>
    <Gap />
    {['Treinos concluídos','Volume em kg','Minutos de estudo','Dias com hábitos','Sono médio em minutos'].map((label,i) => {
      const v = values[i], prev = before[i];
      return <Row key={label} style={{ gap: 12, minHeight: 60, paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.border }}>
        <View style={{ flex: 1 }}><Txt weight="medium">{label}</Txt><Muted size={13} num>{prev ? `${fmtInt(prev)} no período anterior` : 'Sem registro no período anterior'}</Muted></View>
        <Txt size={20} weight="semibold" num color={v ? colors.text : colors.textDim}>{v === null ? '–' : fmtInt(v)}</Txt>
      </Row>;
    })}
    <LinkRow title="Peso e balanço diário" icon="trending-up-outline" to="/progresso" />
    <Gap h={24} />
  </>} detail={<>
    <Card>
      <Muted>Progresso pessoal</Muted>
      <Txt size={28} weight="semibold">{level}</Txt>
      <Txt num>{xp} XP{next ? ' · ' + (100 - xp % 100) + ' até ' + next : ''}</Txt>
      <Gap /><Bar value={next ? xp % 100 / 100 : 1} />
      <Gap /><Muted size={13}>10 XP por dia em cada área com registro. Dias de descanso mantêm seus pontos.</Muted>
    </Card>
    <Section title="Por área" />
    {areas.map((area,i) => <Row style={{ gap: 10, paddingVertical: 15, borderBottomWidth: 1, borderColor: colors.border }} key={area}>
      <Txt style={{ flex: 1 }}>{area}</Txt>
      <Txt num>{byArea[i] ? byArea[i] + ' XP' : 'Sem registros'}</Txt>
    </Row>)}
  </>} />;
}
