import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { shiftOf } from '@/engines/routine';
import type { Weekday } from '@/engines/types';
import { savePrefs } from '@/state/prefs';
import { putWithUndo, saveAll, useStore } from '@/state/store';
import { addDays, dur, fullDate, hm, parseHM, todayISO, WEEK_SHORT, weekdayOf } from '@/state/time';
import { Button, Chip, Gap, IconButton, ListItem, Muted, Row, Screen, Section, TopBar } from '@/ui/components';
import { useDayPlan } from '@/ui/hooks';
import { Hora } from '@/ui/Hora';
import { goBack } from '@/ui/nav';
import { Choices, DAYS, daysLabel, EditSheet, Picks, ValueRow } from '@/ui/settings';

type Editing = 'work' | 'sleep' | 'training' | 'study' | 'date' | 'today';
const ALL: Weekday[] = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS: Weekday[] = [1, 2, 3, 4, 5];
const span = (w: { start: number; end: number }) => `${hm(w.start)} às ${hm(w.end)}${w.end <= w.start ? ' do dia seguinte' : ''}`;

export default function Rotina() {
  const settings = useStore((s) => s.data.settings.main);
  const profile = useStore((s) => s.data.profile.me);
  const toast = useStore((s) => s.showToast);
  const today = todayISO();
  const plan = useDayPlan(today);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [a, setA] = useState('09:00'); const [b, setB] = useState('18:00');
  const [days, setDays] = useState<Weekday[]>([]);
  const [busy, setBusy] = useState(true); // tem trabalho ou aula
  const [date, setDate] = useState(today);
  if (!settings || !profile) return null;
  const on = settings.modules;
  const train = plan?.blocks.find((x) => x.kind === 'treino' && x.status === 'pendente');
  const exceptions = Object.entries(settings.dayWork ?? {}).filter(([d]) => d >= today).sort();

  const load = (d: string) => { const w = shiftOf(settings, d); setDate(d); setBusy(!!w); setA(hm((w ?? settings.work)?.start ?? 540)); setB(hm((w ?? settings.work)?.end ?? 1080)); };
  const open = (e: Editing) => {
    if (e === 'work') { setBusy(!!settings.work); setA(hm(settings.work?.start ?? 540)); setB(hm(settings.work?.end ?? 1080)); setDays(settings.workDays ?? (settings.work ? ALL : WEEKDAYS)); }
    if (e === 'sleep') { setA(hm(settings.bedtimeMin)); setB(hm(settings.wakeMin)); }
    if (e === 'training') { setA(hm(settings.training.start)); setB(hm(settings.training.end)); setDays(profile.trainingDays); }
    if (e === 'study') setA(hm(profile.studyTimeMin));
    if (e === 'today' && train) setA(hm(train.start));
    if (e === 'date') load(today);
    setEditing(e);
  };
  const start = parseHM(a)!; const end = parseHM(b)!;
  const SAME = 'Escolha horários diferentes para o começo e o fim.';
  const save = async (): Promise<string | void> => {
    if (editing === 'work') {
      if (busy && start === end) return SAME;
      if (busy && !days.length) return 'Escolha pelo menos um dia.';
      await savePrefs({ settings: { work: busy ? { start, end } : null, workDays: days.length === 7 || !busy ? undefined : days } });
    }
    if (editing === 'date') {
      if (busy && start === end) return SAME;
      await savePrefs({ settings: { dayWork: { ...settings.dayWork, [date]: busy ? { start, end } : null } } });
    }
    if (editing === 'sleep') { if (start === end) return SAME; await savePrefs({ settings: { bedtimeMin: start, wakeMin: end } }); }
    if (editing === 'training') {
      if (end <= start) return 'O fim precisa ser depois do começo, no mesmo dia.';
      if (!days.length) return 'Escolha pelo menos um dia. Para parar de treinar, desligue Treino em Áreas e metas.';
      await savePrefs({ settings: { training: { start, end } }, profile: { trainingTimeMin: start, trainingDays: [...days].sort((x, y) => x - y) } }, ['treino']);
    }
    if (editing === 'study') await savePrefs({ profile: { studyTimeMin: start } }, ['estudo', 'revisao']);
    if (editing === 'today') {
      const live = useStore.getState().data.blocks[today];
      if (!live || !train || !live.blocks.some((x) => x.id === train.id && x.status === 'pendente')) return 'O treino de hoje já mudou. Feche e confira o plano.';
      await saveAll([{ c: 'blocks', item: { ...live, blocks: live.blocks.map((x) => x.id === train.id ? { ...x, start } : x).sort((x, y) => x.start - y.start) } }]);
    }
    toast(editing === 'today' ? 'Mudou só hoje. Sua rotina continua igual.' : editing === 'date' ? `Vale só em ${fullDate(date)}.` : 'Rotina salva.');
  };
  const drop = (d: string) => { const { [d]: _, ...rest } = settings.dayWork ?? {}; putWithUndo('settings', { ...settings, dayWork: rest }, 'Exceção retirada.'); };
  const TITLE: Record<Editing, [string, string?]> = {
    work: ['Trabalho ou aula', 'Vale toda semana, nos dias marcados.'], sleep: ['Sono', 'O horário em que você costuma dormir e acordar.'], training: ['Treino', 'Muda a rotina e o treino de hoje, se ele ainda não começou.'],
    study: ['Estudo', 'O horário em que você costuma estudar.'], date: ['Mudar um dia', 'A rotina habitual continua igual.'], today: ['Treino de hoje', 'Muda só hoje.'],
  };
  const yes = <Choices items={[['sim', 'Tenho horário'], ['nao', editing === 'date' ? 'Dia livre' : 'Não tenho']]} value={busy ? 'sim' : 'nao'} onChange={(v) => setBusy(v === 'sim')} />;
  const sleepMin = (end - start + 1440) % 1440;
  return <Screen>
    <TopBar title="Minha rotina" onBack={() => goBack('/configuracoes')} />
    <ValueRow title="Trabalho ou aula" value={settings.work ? `${span(settings.work)} · ${daysLabel(settings.workDays ?? ALL)}` : 'Sem horário fixo'} onPress={() => open('work')} />
    {on.agenda ? <ValueRow title="Escala e plantões" value="12×36, 24×48 e 24×72 ficam na agenda" onPress={() => router.push('/agenda')} /> : null}
    <ValueRow title="Sono" value={`${hm(settings.bedtimeMin)} às ${hm(settings.wakeMin)}`} onPress={() => open('sleep')} />
    {on.treino ? <ValueRow title="Treino" value={`A partir de ${hm(settings.training.start)} · ${daysLabel(profile.trainingDays)}`} onPress={() => open('training')} /> : null}
    {on.estudos ? <ValueRow title="Estudo" value={`Às ${hm(profile.studyTimeMin)}`} onPress={() => open('study')} /> : null}

    <Section title="Só em uma data" />
    {on.treino && train ? <ValueRow title="Treino de hoje" value={`Às ${hm(train.start)}`} onPress={() => open('today')} /> : null}
    <ValueRow title="Trabalho ou aula em um dia" value="Folga, troca de turno ou horário diferente" onPress={() => open('date')} />
    {exceptions.map(([d, w]) => <ListItem key={d} title={`${WEEK_SHORT[weekdayOf(d)]}, ${fullDate(d)}`} subtitle={w ? span(w) : 'Dia livre'} right={<IconButton name="close" label={`Voltar ao horário habitual em ${fullDate(d)}`} onPress={() => drop(d)} />} />)}

    <EditSheet title={TITLE[editing ?? 'work'][0]} note={TITLE[editing ?? 'work'][1]} visible={!!editing} onClose={() => setEditing(null)} onSave={save}>
      {editing === 'date' ? <><Row style={{ gap: 8, flexWrap: 'wrap' }}>{Array.from({ length: 14 }, (_, i) => addDays(today, i)).map((d, i) => <Chip key={d} label={i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : `${WEEK_SHORT[weekdayOf(d)]} ${Number(d.slice(8))}`} active={d === date} onPress={() => load(d)} />)}</Row><Gap h={16} />{yes}<Gap /></> : null}
      {editing === 'work' ? <>{yes}<Gap /></> : null}
      {editing === 'today' || editing === 'study' ? <Hora label="Começo" value={a} onChange={setA} />
        : (editing === 'work' || editing === 'date') && !busy ? null
        : <View style={{ gap: 8 }}><Hora label={editing === 'sleep' ? 'Deito' : 'Começo'} value={a} onChange={setA} /><Hora label={editing === 'sleep' ? 'Acordo' : editing === 'training' ? 'Até' : 'Fim'} value={b} onChange={setB} /></View>}
      {(editing === 'work' && busy) || editing === 'training' ? <><Gap h={16} /><Muted size={14}>Dias</Muted><Gap h={8} /><Picks items={DAYS} value={days} onChange={setDays} /></> : null}
      {(editing === 'work' || editing === 'date') && busy && end < start ? <Muted size={14} style={{ marginTop: 12 }}>Termina no dia seguinte.</Muted> : null}
      {editing === 'sleep' ? <Muted size={14} num style={{ marginTop: 12 }}>{dur(sleepMin)} na cama. Sua meta é dormir {dur(settings.sleepGoalMin)}.</Muted> : null}
    </EditSheet>
  </Screen>;
}
