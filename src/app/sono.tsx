import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { goBack } from '@/ui/nav';
import { apiConfigured, fn } from '@/integration/api';
import { putWithUndo, useStore } from '@/state/store';
import { addDays, dur, hm, parseHM, todayISO, WEEK_SHORT, weekdayOf } from '@/state/time';
import { BarChart } from '@/ui/charts';
import { Button, Card, Chip, Field, Gap, Icon, ListItem, Muted, Row, Screen, Sheet, TopBar, Txt } from '@/ui/components';
import { useSleepState } from '@/ui/hooks';
import { colors } from '@/ui/theme';

export default function Sono() {
  const settings = useStore((s) => s.data.settings.main);
  const sleepMap = useStore((s) => s.data.sleep);
  const toast = useStore((s) => s.showToast);
  const st = useSleepState();
  const [open, setOpen] = useState(false);
  const [bed, setBed] = useState('23:00');
  const [wake, setWake] = useState('06:45');
  const [day, setDay] = useState(todayISO());
  const [link, setLink] = useState<string | null>(null);
  if (!settings || !st) return null;
  const today = todayISO();
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const bars = days.map((d) => { const m = sleepMap[d]?.minutes ?? 0; return { label: WEEK_SHORT[weekdayOf(d)], value: m, top: m ? dur(m).replace(' 0', ' ') : '–' }; });
  const b = parseHM(bed); const w = parseHM(wake);
  const minutes = b !== null && w !== null ? ((w - b + 1440) % 1440) : 0;

  const save = () => {
    putWithUndo('sleep', { id: day, date: day, minutes }, `Sono de ${dur(minutes)} registrado.`);
    setOpen(false);
  };
  const connect = async () => {
    try { const r = await fn.tokenIssue('sleep-intake'); setLink(r.url); }
    catch (e) { toast(e instanceof Error ? e.message : 'Falha ao gerar o link.'); }
  };

  return (
    <Screen>
      <TopBar title="Sono" onBack={() => goBack('/hoje')} right={<Button title="Registrar" icon="add" variant="outline" small onPress={() => setOpen(true)} />} />
      <Card accent style={{ paddingLeft: 22 }}>
        <Row><Txt size={18} weight="semibold" style={{ flex: 1 }}>Dívida atual:</Txt><Txt size={32} weight="bold" num>{st.debt.debtMin ? `-${st.debt.debtMin} min` : '0 min'}</Txt></Row>
        {st.debt.debtMin ? (
          <View style={{ backgroundColor: colors.surface3, borderRadius: 12, padding: 14, marginTop: 12 }}>
            <Txt num>Dormir <Txt weight="bold" color={colors.accent} num>{hm(settings.bedtimeMin).replace(':', 'h')}</Txt> hoje recupera <Txt weight="bold" color={colors.accent} num>{st.debt.recoveryMinIfBedAt} min</Txt></Txt>
          </View>
        ) : null}
        <Muted size={14} num style={{ marginTop: 12 }}>Média 7d: {st.debt.avg7dMin ? dur(st.debt.avg7dMin) : '–'}  ·  Meta: {dur(st.debt.goalMin)}</Muted>
        <Muted size={13} style={{ marginTop: 6 }}>{st.readiness.message}</Muted>
      </Card>
      <Gap h={14} />
      <Card featured>
        <Txt size={19} weight="bold">Últimos 7 dias</Txt>
        <Muted num>Meta: {dur(settings.sleepGoalMin)}</Muted>
        <Gap h={8} />
        <BarChart bars={bars} goal={settings.sleepGoalMin} />
      </Card>
      <Gap h={14} />
      <ListItem title="Registrar sono por automação" subtitle={link ? 'Link criado · toque para ver' : apiConfigured() ? 'Cria um link para apps de rotina e automação' : 'Precisa de conta'}
        left={<View style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: colors.surface3, alignItems: 'center', justifyContent: 'center' }}><Icon name="layers-outline" color={colors.accent} /></View>}
        onPress={link ? () => toast(link) : connect} />
      {link ? <Muted size={12} selectable style={{ marginTop: 8 }}>No app Atalhos: obter conteúdo de URL → POST com JSON {'{ "date": "AAAA-MM-DD", "minutes": N }'} para: {link}</Muted> : null}
      <Sheet visible={open} onClose={() => setOpen(false)}>
        <Txt size={20} weight="bold">Registrar sono</Txt>
        <Gap />
        <Row style={{ gap: 8 }}>{[0, -1].map((o) => { const d = addDays(today, o); return <Chip key={d} label={o === 0 ? 'Esta noite (hoje)' : 'Ontem'} active={day === d} onPress={() => setDay(d)} />; })}</Row>
        <Gap />
        <Row style={{ gap: 10 }}>
          <View style={{ flex: 1 }}><Muted size={13}>Deitou</Muted><Field value={bed} onChangeText={setBed} placeholder="23:00" /></View>
          <View style={{ flex: 1 }}><Muted size={13}>Acordou</Muted><Field value={wake} onChangeText={setWake} placeholder="06:45" /></View>
        </Row>
        <Txt center num size={18} weight="semibold" style={{ marginVertical: 16 }}>{minutes ? dur(minutes) : 'Horário inválido'}</Txt>
        <Button title="Salvar" onPress={save} disabled={!minutes} />
      </Sheet>
    </Screen>
  );
}
