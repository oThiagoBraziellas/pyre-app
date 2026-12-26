import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { goBack } from '@/ui/nav';
import { apiConfigured, fn } from '@/integration/api';
import { putWithUndo, useStore } from '@/state/store';
import { addDays, dur, hm, parseHM, todayISO, WEEK_SHORT, weekdayOf } from '@/state/time';
import { BarChart } from '@/ui/charts';
import { Button, Chip, Field, Gap, Icon, ListItem, Muted, Row, Screen, Section, Sheet, TopBar, Txt } from '@/ui/components';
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
      <TopBar title="Sono" onBack={() => goBack('/performance')} right={<Button title="Registrar" icon="add" variant="outline" small onPress={() => setOpen(true)} />} />
      <Muted>Dívida de sono</Muted>
      <Txt size={40} weight="semibold" num>{st.debt.debtMin ? dur(st.debt.debtMin) : 'Em dia'}</Txt>
      {st.debt.debtMin ? <Txt num style={{ marginTop: 4 }}>Dormir às {hm(settings.bedtimeMin)} hoje recupera {st.debt.recoveryMinIfBedAt} min.</Txt> : null}
      <Muted size={14} num style={{ marginTop: 4 }}>{st.readiness.message}</Muted>
      <Section title="Últimos 7 dias" right={<Muted size={14} num>{st.debt.avg7dMin ? `Média ${dur(st.debt.avg7dMin)} · ` : ''}Meta {dur(settings.sleepGoalMin)}</Muted>} />
      {bars.some((x) => x.value) ? <BarChart bars={bars} goal={settings.sleepGoalMin} />
        : <Muted style={{ paddingBottom: 12 }}>Registre a primeira noite para ver a semana aqui.</Muted>}
      <Gap />
      <ListItem title="Registrar sono por automação" subtitle={link ? 'Link criado · toque para ver' : apiConfigured() ? 'Cria um link para apps de rotina e automação' : 'Precisa de conta'}
        left={<Icon name="link-outline" color={colors.textMuted} />}
        onPress={link ? () => toast(link) : connect} />
      {link ? <Muted size={12} selectable style={{ marginTop: 8 }}>No app Atalhos: obter conteúdo de URL → POST com JSON {'{ "date": "AAAA-MM-DD", "minutes": N }'} para: {link}</Muted> : null}
      <Sheet visible={open} onClose={() => setOpen(false)}>
        <Txt size={20} weight="semibold">Registrar sono</Txt>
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
