import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { workOn } from '@/engines/routine';
import { daySummary } from '@/engines/schedule';
import type { Block } from '@/engines/types';
import type { Settings } from '@/state/models';
import { hm } from '@/state/time';
import { Button, Card, Muted, Row, Txt } from './components';
import { colors } from './theme';

export function DayWindow({blocks, settings, now, date}: {blocks: Block[]; settings: Settings; now: number; date: string}) {
  const events = blocks.filter(b => b.kind === 'evento' && b.status !== 'pulado');
  if (!events.length) return null;
  const { free, conflict } = daySummary(blocks, workOn(settings, date), settings.wakeMin, settings.bedtimeMin, now);
  const slot = free[0];
  const title = conflict ? 'Dois planos no mesmo horário' : slot ?
    (slot.start === now ? 'Livre agora' : 'Próximo horário livre') : 'Agenda de hoje';
  const detail = conflict ? conflict.title + ' às ' + hm(conflict.start) + ' coincide com um compromisso.' :
    slot ? hm(slot.start) + ' – ' + (slot.end === 1440 ? '24:00' : hm(slot.end)) : 'Sem intervalos de 20 min até a hora de dormir.';
  return <Card style={{gap:10, marginBottom:16}}>
    <Txt weight="semibold" color={colors.accentSoft}>{title}</Txt>
    <Txt size={slot && !conflict ? 30 : 17} weight={slot && !conflict ? 'display' : 'medium'} num>{detail}</Txt>
    <View accessible accessibilityLabel="Dia completo com compromissos em azul" style={{height:8,borderRadius:4,backgroundColor:colors.surface3,overflow:'hidden'}}>
      {events.map(e => <View key={e.id} style={{position:'absolute',height:8,left:`${e.start/14.4}%`,width:`${e.durationMin/14.4}%`,backgroundColor:colors.accent}} />)}
      <View style={{position:'absolute',left:`${now/14.4}%`,height:8,width:2,backgroundColor:colors.text}} />
    </View>
    <Row style={{justifyContent:'space-between'}}>{['00h','06h','12h','18h','24h'].map(t => <Muted size={12} key={t}>{t}</Muted>)}</Row>
    <Row style={{gap:8,flexWrap:'wrap'}}>
      <Muted style={{flex:1}} size={13}>Azul · compromissos</Muted>
      <Button small variant={conflict ? 'light' : 'outline'} title={conflict ? 'Rever horários' : 'Abrir agenda'}
        onPress={() => router.push(conflict ? '/replan' : '/agenda')} />
    </Row>
  </Card>;
}
