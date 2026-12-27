import React, { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { fastState } from '@/engines';
import { newId } from '@/state/db';
import { alertAt } from '@/state/notify';
import { putWithUndo, useList, useStore } from '@/state/store';
import { hm, todayISO } from '@/state/time';
import { minOfDay } from '@/state/plan';
import { Button, Chip, Gap, ListItem, Muted, Row, Screen, Section, TopBar, Txt } from '@/ui/components';
import { useNow } from '@/ui/hooks';
import { PyreHero } from '@/ui/mascot';
import { goBack } from '@/ui/nav';
import { Ring } from '@/ui/Ring';
import { colors } from '@/ui/theme';

const GOALS = [12, 14, 16, 18];
const span = (h: number) => `${Math.floor(h)} h ${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;

export default function Jejum() {
  const now = useNow(1000);
  const { width } = useWindowDimensions();
  const fasts = useList('fasts').sort((a, b) => b.startedAt - a.startedAt);
  const age = useStore(s => s.data.profile.me?.ageYears);
  const open = fasts.find((f) => !f.endedAt);
  const [goalH, setGoal] = useState(12);
  const st = open ? fastState(open, now.ms) : null;
  const size = Math.min(width - 48, 320);
  return (
    <Screen footer={open ? <Button title="Encerrar jejum" variant={st!.done ? 'primary' : 'outline'} onPress={() => { putWithUndo('fasts', { ...open, endedAt: Date.now() }, 'Jejum encerrado.'); void alertAt('jejum', null, '', ''); }} />
      : !age || age < 18 ? <Muted center>Registro de jejum disponível apenas para adultos com idade informada.</Muted>
      : <Button title={`Começar ${goalH} horas agora`} icon="play" onPress={() => { const startedAt = Date.now(); putWithUndo('fasts', { id: newId(), startedAt, endedAt: null, goalH }, 'Jejum começou.'); void alertAt('jejum', startedAt + goalH * 3600000, 'Janela aberta', `Você completou ${goalH} horas de jejum.`); }} />}>
      <TopBar scene="esperar" title="Jejum" onBack={() => goBack('/dieta')} />
      <View style={{ alignItems: 'center', paddingVertical: 18 }}>
        <Ring size={size} stroke={16} value={st?.value ?? 0}>
          <PyreHero mood={st?.done ? 'feliz' : open ? 'sono' : 'normal'} size={size * 0.4} />
          <Txt size={40} weight="bold" num>{st ? span(st.hours) : `${goalH} h`}</Txt>
          <Muted num>{st ? st.done ? 'Meta cumprida' : `até ${hm(minOfDay(st.endsAt))}` : 'sua meta'}</Muted>
        </Ring>
      </View>
      {!open ? <Row style={{ gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>{GOALS.map((g) => <Chip key={g} label={`${g} horas`} active={g === goalH} onPress={() => setGoal(g)} />)}</Row> : null}
      <Muted size={14} center style={{ marginTop: 18 }}>O cronômetro é opcional. Evite o jejum na gravidez, amamentação ou se tiver histórico de transtorno alimentar. Se tiver diabetes ou usar medicação, converse com sua equipe de saúde antes de iniciar.</Muted>
      <Gap />
      {fasts.some((f) => f.endedAt) ? <><Section title="Últimos" />{fasts.filter((f) => f.endedAt).slice(0, 7).map((f) => { const s = fastState(f, now.ms); return <ListItem key={f.id} title={span(s.hours)} subtitle={`${todayISO(new Date(f.startedAt)).split('-').reverse().join('/')} · meta de ${f.goalH} horas`} right={<Txt size={14} weight="semibold" color={s.done ? colors.accent : colors.textMuted}>{s.done ? 'Cumprida' : `${Math.round(s.value * 100)}%`}</Txt>} />; })}</> : null}
    </Screen>
  );
}
