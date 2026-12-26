import React from 'react';
import { bestRun, heartZones, maxHeart, paceLabel, predictTime } from '@/engines';
import { useList, useStore } from '@/state/store';
import { addDays, fmt1, mmss, todayISO } from '@/state/time';
import { Card, Muted, Row, Screen, Section, TopBar, Txt } from '@/ui/components';
import { PyreEmpty } from '@/ui/mascot';
import { goBack } from '@/ui/nav';
import { colors } from '@/ui/theme';

const RACES = [[3000, '3 km'], [5000, '5 km'], [10000, '10 km'], [21097.5, 'Meia maratona'], [42195, 'Maratona']] as const;
export default function Ritmos() {
  const age = useStore((s) => s.data.profile.me?.ageYears);
  const since = addDays(todayISO(), -90);
  const best = bestRun(useList('runs').filter((r) => r.date >= since).map((r) => r.metrics));
  const line = (key: string, label: string, value: string, note: string) => <Row key={key} style={{ minHeight: 54, gap: 12, borderTopWidth: 1, borderColor: colors.border }}>
    <Txt style={{ flex: 1 }}>{label}</Txt><Muted size={13} num>{note}</Muted><Txt size={20} weight="semibold" num style={{ minWidth: 86, textAlign: 'right' }}>{value}</Txt></Row>;
  return <Screen>
    <TopBar scene="corrida" title="Ritmos e batimentos" onBack={() => goBack('/treino')} />
    <Section title="Tempo provável" />
    {!best ? <PyreEmpty move="corrida">Grave uma corrida de 1 km ou mais. Daqui sai o seu tempo provável em outras distâncias.</PyreEmpty> : <Card>
      <Muted size={14} style={{ marginBottom: 10 }} num>Pela sua melhor corrida em 90 dias: {fmt1(best.distanceM / 1000)} km em {mmss(best.activeSec)}.</Muted>
      {RACES.map(([m, label]) => { const t = predictTime(best.distanceM, best.activeSec, m); return line(label, label, t ? mmss(t) : '–', t ? `${paceLabel(t / (m / 1000))} /km` : 'longe demais para prever'); })}
      <Muted size={13} style={{ marginTop: 12 }}>É uma conta. Calor, subida e treino longo mudam o resultado.</Muted></Card>}
    {age ? <><Section title="Zonas de batimento" /><Card>
      {heartZones(age).map((z) => line(z.name, z.name, `${z.from}–${z.to}`, 'por minuto'))}
      <Muted size={13} style={{ marginTop: 12 }} num>Máximo estimado de {maxHeart(age)} pela idade. O seu pode ser uns 10 a mais ou a menos.</Muted></Card></> : null}
  </Screen>;
}
