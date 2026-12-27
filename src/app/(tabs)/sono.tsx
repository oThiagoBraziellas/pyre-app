import { ContextDay } from '@/ui/ContextDay';
import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import type { EnergyLevel } from '@/engines/types';
import { overlapsNight } from '@/engines/flow';
import { earlierBed, sleepDebt } from '@/engines';
import { eventsForDay, minOfDay, nightsByDate } from '@/state/plan';
import { useList, useStore } from '@/state/store';
import { addDays, dur, hm, parseHM, todayISO, WEEK_SHORT, weekdayOf } from '@/state/time';
import { BarChart } from '@/ui/charts';
import { Button, Card, Chip, Gap, Icon, ListItem, Muted, Row, Screen, Section, Sheet, Txt } from '@/ui/components';
import { useSleepState } from '@/ui/hooks';
import { Hora } from '@/ui/Hora';
import { HubBar, LinkRow } from '@/ui/layout/Hub';
import { Reveal } from '@/ui/motion';
import { Palco } from '@/ui/Palco';
import { colors } from '@/ui/theme';

const isoOf = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const ENERGY: [EnergyLevel, string][] = [[1, 'Com cansaço'], [2, 'Normal'], [3, 'Com energia']];

export default function Sono() {
  const settings = useStore((s) => s.data.settings.main);
  const manual = useStore((s) => s.data.sleep);
  const nights = nightsByDate(manual);
  const checkins = useStore((s) => s.data.checkins);
  const put = useStore((s) => s.put);
  const remove = useStore((s) => s.remove);
  const events = useList('events');
  const [energy, setEnergy] = useState<EnergyLevel | null>(null);
  const toast = useStore((s) => s.showToast);
  const st = useSleepState();
  const [open, setOpen] = useState(false);
  const [bed, setBed] = useState(() => hm(settings?.bedtimeMin ?? 1380));
  const [wake, setWake] = useState(() => hm(settings?.wakeMin ?? 405));
  const [day, setDay] = useState(todayISO());
  if (!settings || !st) return null;
  const today = todayISO();
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const bars = days.map((d) => { const m = nights.get(d)?.minutes ?? 0; return { label: WEEK_SHORT[weekdayOf(d)], value: m, top: m ? dur(m).replace(' 0', ' ') : '–' }; });
  const debt = sleepDebt(bars.map((x) => x.value), settings.sleepGoalMin);
  const tomorrow = addDays(today, 1);
  const first = settings.modules.agenda ? eventsForDay(tomorrow, events).filter((e) => isoOf(e.start) === tomorrow && minOfDay(e.start) > 0)[0] : undefined;
  const early = earlierBed({ firstMin: first ? minOfDay(first.start) : null, bedMin: settings.bedtimeMin, wakeMin: settings.wakeMin, goalMin: settings.sleepGoalMin });
  const conflict = settings.modules.agenda && overlapsNight(early?.bed ?? settings.bedtimeMin, early?.wake ?? settings.wakeMin,
    eventsForDay(today, events), eventsForDay(tomorrow, events));
  const b = parseHM(bed); const w = parseHM(wake);
  const minutes = b !== null && w !== null ? ((w - b + 1440) % 1440) : 0;

  const save = () => {
    const previous = manual[day];
    const checkin = checkins[day];
    put('sleep', { id: day, date: day, minutes, bed: b!, wake: w! });
    if (energy) put('checkins', { ...checkin, id: day, energy });
    toast(`${dur(minutes)} de sono registradas.`, () => {
      if (previous) put('sleep', previous); else remove('sleep', day);
      if (!energy) return;
      if (checkin) put('checkins', checkin); else remove('checkins', day);
    });
    setEnergy(null);
    setOpen(false);
  };
  /** Abre a noite com o que já foi anotado; sem anotação, com o horário de costume. */
  const pick = (d: string) => { const n = nights.get(d); setDay(d); setBed(hm(n?.bed ?? settings.bedtimeMin)); setWake(hm(n?.wake ?? settings.wakeMin)); setEnergy(null); };
  const mine = manual[day];
  const erase = () => { remove('sleep', day); setOpen(false); toast('Noite apagada.', () => put('sleep', mine)); };

  return (
    <Screen>
      <HubBar title="Sono" note={st.night ? `${dur(st.night.minutes)} na última noite` : undefined} />
      <Palco move="dormir" title={conflict ? 'Horários em conflito' : early ? `Hoje, deite às ${hm(early.bed)}` : `Deitar às ${hm(settings.bedtimeMin)}`} note={conflict ? 'Confira sua agenda antes de planejar o sono' : `Acordar às ${hm(early?.wake ?? settings.wakeMin)}`} art={176} />
      <Gap h={14} />
      <ContextDay area="sono" />
      <Reveal><Card style={{ overflow: 'hidden', padding: 22 }}>
      {st.night ? <>
        <Txt size={48} num>{dur(st.night.minutes)}</Txt>
        <Muted num>na última noite{checkins[today]?.energy ? ` · acordou ${ENERGY.find(([v]) => v === checkins[today].energy)![1].toLowerCase()}` : ''}</Muted>
      </> : <>
        <Txt size={22} weight="semibold">Como foi a noite?</Txt>
        <Muted>Leva cinco segundos: a hora em que deitou e a hora em que acordou.</Muted>
      </>}
      <Gap h={18} />
      <Button title={st.night ? 'Corrigir ou anotar outra noite' : 'Anotar noite'} variant={st.night ? 'outline' : 'primary'} onPress={() => { pick(today); setOpen(true); }} />
      </Card></Reveal>
      <Section title="Últimos 7 dias" right={<Muted size={14} num>Meta {dur(settings.sleepGoalMin)}</Muted>} />
      {bars.some((x) => x.value) ? <>
        <BarChart bars={bars} goal={settings.sleepGoalMin} />
        <Row style={{ gap: 12, marginTop: 12 }}>
          <Card style={{ flex: 1 }}><Txt size={26} weight="bold" num>{st.stats.avgMin === null ? '–' : dur(st.stats.avgMin)}</Txt><Muted size={13} num>média de {st.stats.nights} {st.stats.nights === 1 ? 'noite' : 'noites'}</Muted></Card>
          <Card style={{ flex: 1 }}><Txt size={26} weight="bold" num>{st.stats.varyMin === null ? '–' : `±${st.stats.varyMin} min`}</Txt><Muted size={13}>{st.stats.varyMin === null ? 'regularidade: faltam noites' : 'variação de horário'}</Muted></Card>
        </Row>
        {debt >= 30 ? <Muted size={14} num style={{ marginTop: 12 }}>Faltaram {dur(debt)} para a meta nas noites que você anotou.</Muted> : null}
      </> : <Muted>A primeira noite anotada aparece aqui.</Muted>}
      <Section title="Hoje à noite" />
      {conflict ? <Card><Txt weight="semibold">Sua agenda coincide com o sono</Txt>
        <Muted style={{marginTop:6}}>Há um compromisso no horário reservado para dormir. Confira os horários antes de planejar o descanso.</Muted>
        <Button title="Conferir agenda" small variant="outline" style={{marginTop:12}} onPress={() => router.push('/agenda')} />
      </Card> : <>
      {early ? <ListItem left={<Icon name="alarm-outline" color={colors.accentSoft} />} title={`Amanhã começa cedo: deite às ${hm(early.bed)}`} subtitle={`${first!.title} às ${hm(minOfDay(first!.start))}. Acordando às ${hm(early.wake)} você cumpre a meta`} /> : null}
      <ListItem left={<Icon name="moon-outline" color={colors.textMuted} />} title={`Deitar às ${hm(settings.bedtimeMin)}`} subtitle="Seu horário habitual" />
      <ListItem left={<Icon name="cafe-outline" color={colors.textMuted} />} title={`Último café até ${hm(settings.bedtimeMin - 9 * 60)}`} subtitle="Cerca de 9 horas antes de deitar" />
      </>}
      <Gap />
      <LinkRow title="Horários de sono" note="Mudar a rotina" icon="time-outline" to="/configuracoes/rotina" />
      <LinkRow title="Receber o sono de outro app" note="Saúde, relógio ou automação" icon="link-outline" to="/conexoes" />
      <Sheet visible={open} onClose={() => setOpen(false)}>
        <Txt size={20} weight="semibold">Registrar sono</Txt>
        <Gap />
        <Muted size={14}>Dia em que acordou</Muted>
        <Row style={{ gap: 8, marginTop: 8, flexWrap: 'wrap' }}>{[...days].reverse().map((d, i) => <Chip key={d} label={i === 0 ? 'Hoje' : i === 1 ? 'Ontem' : `${WEEK_SHORT[weekdayOf(d)]} ${Number(d.slice(8))}`} active={day === d} onPress={() => pick(d)} />)}</Row>
        <Gap />
        <View style={{ gap: 10 }}><Hora label="Deitou" value={bed} onChange={setBed} step={5} /><Hora label="Acordou" value={wake} onChange={setWake} step={5} /></View>
        <Txt center num size={18} weight="semibold" style={{ marginVertical: 16 }}>{minutes ? dur(minutes) : 'Horário inválido'}</Txt>
        <Muted size={14}>Como você acordou? Opcional.</Muted>
        <Row style={{ gap: 8, marginTop: 8, marginBottom: 18, flexWrap: 'wrap' }}>{ENERGY.map(([v, l]) => <Chip key={v} label={l} active={(energy ?? checkins[day]?.energy) === v} onPress={() => setEnergy(v)} />)}</Row>
        <Button title="Salvar" onPress={save} disabled={!minutes} />
        {mine ? <Button title="Apagar esta noite" variant="ghost" style={{ marginTop: 8 }} onPress={erase} /> : null}
      </Sheet>
    </Screen>
  );
}
