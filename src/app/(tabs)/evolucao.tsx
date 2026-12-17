import React, { useState } from 'react';
import { View } from 'react-native';
import { useList, useStore } from '@/state/store';
import { addDays, fmtInt } from '@/state/time';
import { Constancia } from '@/ui/Constancia';
import { Hub, LinkRow } from '@/ui/layout/Hub';
import { useNow } from '@/ui/hooks';
import { Bar, Chip, Gap, Muted, Row, Txt } from '@/ui/components';

export default function Evolucao() {
  const { date } = useNow();
  const [days, setDays] = useState(7);
  const hasWeight = useStore(s => !!s.data.profile.me?.weightKg);
  const sessions = useList('sessions').filter(s => s.endedAt);
  const studies = useList('study_sessions').filter(s => s.minutes > 0);
  const nights = useList('sleep').filter(s => s.minutes > 0);
  const habits = useList('routines').filter(r => r.kind === 'habit').flatMap(r => r.done);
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
    <Gap h={18} />
    <Muted size={13}>Período atual · anterior de mesma duração</Muted>
    {['Treinos concluídos','Volume em kg','Minutos de estudo','Dias com hábitos','Sono médio em minutos'].map((label,i) => {
      const v = values[i], prev = before[i];
      return <View key={label} style={{ paddingVertical: 14 }}>
        <Row><Txt style={{ flex: 1 }}>{label}</Txt><Txt weight="semibold" num>{v === null ? '—' : fmtInt(v)} <Muted>· {prev === null ? '—' : fmtInt(prev)}</Muted></Txt></Row>
        <Gap h={7} /><Bar value={(v ?? 0) / Math.max(1,v ?? 0,prev ?? 0)} height={5} />
      </View>;
    })}
    {hasWeight && <LinkRow title="Peso e balanço diário" icon="trending-up-outline" to="/progresso" />}
  </>} detail={<Constancia date={date} entries={[sessions.map(s => s.date), studies.map(s => s.date), habits]} />} />;
}
