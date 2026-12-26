import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { goBack } from '@/ui/nav';
import { expandEvents, parseIcs } from '@/engines';
import { apiConfigured, fn } from '@/integration/api';
import type { AgendaEvent } from '@/state/models';
import { eventsForDay, minOfDay } from '@/state/plan';
import { putWithUndo, useList, useStore } from '@/state/store';
import { addDays, fullDate, hm, parseHM, todayISO, weekOf } from '@/state/time';
import { Button, Chip, Field, Gap, IconButton, Muted, Row, Screen, Section, Sheet, Toggle, TopBar, Txt } from '@/ui/components';
import { WeekStrip } from '@/ui/WeekStrip';
import { colors } from '@/ui/theme';

const Tag = ({ text }: { text: string }) => <Muted size={13}>{text}</Muted>;

export default function Agenda() {
  const today = todayISO();
  const [day, setDay] = useState(today);
  const events = useList('events');
  const blocks = useStore((s) => s.data.blocks[day]?.blocks ?? []);
  const settings = useStore((s) => s.data.settings.main);
  const put = useStore((s) => s.put);
  const remove = useStore((s) => s.remove);
  const toast = useStore((s) => s.showToast);
  const [adding, setAdding] = useState(false);
  const [cfg, setCfg] = useState(false);
  const [title, setTitle] = useState('');
  const [start, setStart] = useState('18:00');
  const [end, setEnd] = useState('18:30');
  const [daily, setDaily] = useState(false);
  const [url, setUrl] = useState(settings?.icalUrl ?? '');
  const [busy, setBusy] = useState(false);
  if (!settings) return null;

  const list = eventsForDay(day, events);
  const pyre = blocks.filter((b) => b.kind === 'treino' || b.kind === 'estudo');
  type Row_ = { key: string; start: number; end: number; title: string; tags: React.ReactNode; pyre?: boolean; ev?: AgendaEvent };
  const rows: Row_[] = [
    ...list.map((e) => ({ key: e.id, start: minOfDay(e.start), end: minOfDay(e.end), title: e.title, ev: e,
      tags: <>{e.source === 'ical' ? <Tag text="iCal externo · Somente leitura" /> : <Tag text={`Local${e.daily ? ' · Diário' : ''}`} />}<Tag text="Bloqueia o horário" />{e.recurring ? <Tag text="Repete" /> : null}</> })),
    ...pyre.map((b) => ({ key: b.id, start: b.start, end: b.start + b.durationMin, title: b.title.replace(' — ', ' · '), pyre: true, tags: <Tag text="Planejado pelo PYRE" /> })),
  ].sort((a, b) => a.start - b.start);

  const sync = async () => {
    if (!url.startsWith('https://')) { toast('Use um endereço https.'); return; }
    setBusy(true);
    try {
      const { ics } = await fn.icalProxy(url.trim());
      const from = new Date(); from.setHours(0, 0, 0, 0);
      const occ = expandEvents(parseIcs(ics), from.getTime() - 86400000, from.getTime() + 21 * 86400000, -new Date().getTimezoneOffset());
      for (const e of events.filter((x) => x.source === 'ical')) remove('events', e.id);
      for (const o of occ) put('events', { ...o, id: `ical-${o.uid}`.replace(/[^a-zA-Z0-9:_-]/g, '_'), source: 'ical' });
      put('settings', { ...settings, icalUrl: url.trim(), icalEnabled: true, icalLastSync: Date.now() });
      // a linha do tempo de hoje e amanhã é refeita para incluir os bloqueios
      remove('blocks', today); remove('blocks', addDays(today, 1));
      toast(`${occ.length} eventos importados.`);
      setCfg(false);
    } catch (e) { toast(e instanceof Error ? e.message : 'Falha ao ler o feed.'); }
    finally { setBusy(false); }
  };

  const addLocal = () => {
    const s = parseHM(start); const e = parseHM(end);
    if (s === null || e === null || e <= s) { toast('Horário inválido.'); return; }
    const [y, m, d] = day.split('-').map(Number);
    const st = new Date(y, m - 1, d, Math.floor(s / 60), s % 60).getTime();
    const id = `loc-${Date.now().toString(36)}`;
    putWithUndo('events', { id, uid: id, title: title.trim(), start: st, end: st + (e - s) * 60000, recurring: daily, source: 'local', daily }, 'Evento criado.');
    if (day === today) remove('blocks', today);
    setAdding(false); setTitle('');
  };

  const minsAgo = settings.icalLastSync ? Math.round((Date.now() - settings.icalLastSync) / 60000) : null;

  return (
    <Screen>
      <TopBar title="Agenda" onBack={() => goBack('/planejamento')} right={<>
        <IconButton name="settings-outline" label="Configurar iCal" onPress={() => setCfg(true)} />
        <Button title="Novo" icon="add" variant="outline" small onPress={() => setAdding(true)} />
      </>} />
      <WeekStrip days={weekOf(today)} today={today} selected={day} onSelect={setDay} />
      <Section title={day === today ? `Hoje, ${fullDate(day)}` : fullDate(day)} />
      {rows.length === 0 ? <Muted>Sem compromissos.</Muted> : rows.map((r) => (
        <Pressable key={r.key} style={{ paddingVertical: 14, borderBottomWidth: 1, borderColor: colors.border }} accessibilityRole={r.ev?.source === 'local' ? 'button' : undefined} accessibilityHint={r.ev?.source === 'local' ? 'Remove o evento' : undefined} disabled={r.ev?.source !== 'local'}
          onPress={r.ev?.source === 'local' ? () => { const ev = r.ev!; remove('events', ev.id); if (day === today) remove('blocks', today); toast('Evento removido.', () => put('events', ev)); } : undefined}>
          <Row style={{ alignItems: 'flex-start', gap: 14 }}>
            <View style={{ width: 62 }}><Txt weight="semibold" num>{hm(r.start)}</Txt><Muted num size={14}>– {hm(r.end)}</Muted></View>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt weight="medium">{r.title}</Txt>
              <Row style={{ gap: 10, flexWrap: 'wrap' }}>{r.tags}</Row>
            </View>
          </Row>
        </Pressable>
      ))}
      <View style={{ paddingVertical: 16 }}>
        <Row style={{ gap: 8 }}>
          <Muted style={{ flex: 1 }} size={14} num>{settings.icalUrl ? `Feed iCal ${settings.icalEnabled ? 'conectado' : 'pausado'}${minsAgo !== null ? ` · Última sync há ${minsAgo} min` : ''}` : 'Nenhum feed iCal conectado'}</Muted>
          {settings.icalUrl ? <Toggle label="Feed iCal" value={settings.icalEnabled} onChange={(v) => { put('settings', { ...settings, icalEnabled: v }); if (!v) { events.filter((e) => e.source === 'ical').forEach((e) => remove('events', e.id)); remove('blocks', today); } }} /> : <Button title="Conectar" small variant="outline" onPress={() => setCfg(true)} />}
        </Row>
      </View>
      <Sheet visible={adding} onClose={() => setAdding(false)}>
        <Txt size={20} weight="semibold">Novo evento local</Txt>
        <Gap />
        <Field value={title} onChangeText={setTitle} placeholder="Título" autoFocus />
        <Gap h={8} />
        <Row style={{ gap: 10 }}>
          <View style={{ flex: 1 }}><Field value={start} onChangeText={setStart} placeholder="Início 18:00" /></View>
          <View style={{ flex: 1 }}><Field value={end} onChangeText={setEnd} placeholder="Fim 18:30" /></View>
        </Row>
        <Row style={{ gap: 8, marginTop: 10 }}><Chip label="Só neste dia" active={!daily} onPress={() => setDaily(false)} /><Chip label="Todo dia" active={daily} onPress={() => setDaily(true)} /></Row>
        <Muted size={13} style={{ marginTop: 10 }}>Eventos viram bloqueios de tempo: o replanejamento não coloca nada por cima.</Muted>
        <Gap h={14} />
        <Button title="Criar" disabled={!title.trim()} onPress={addLocal} />
      </Sheet>
      <Sheet visible={cfg} onClose={() => setCfg(false)}>
        <Txt size={20} weight="semibold">Feed iCal</Txt>
        <Muted style={{ marginTop: 4 }}>Cole o endereço secreto do calendário (Google, Outlook, iCloud). A leitura passa pelo ical-proxy.</Muted>
        <Gap />
        <Field value={url} onChangeText={setUrl} placeholder="https://.../basic.ics" />
        {!apiConfigured() ? <Muted size={13} style={{ marginTop: 8 }}>Requer servidor configurado e conta.</Muted> : null}
        <Gap h={14} />
        <Button title="Sincronizar agora" loading={busy} onPress={sync} disabled={!url.trim()} />
      </Sheet>
    </Screen>
  );
}
