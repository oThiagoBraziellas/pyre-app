import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { goBack } from '@/ui/nav';
import { expandEvents, parseIcs } from '@/engines';
import { apiConfigured, fn } from '@/integration/api';
import type { AgendaEvent } from '@/state/models';
import { eventsForDay, minOfDay } from '@/state/plan';
import { putWithUndo, useList, useStore } from '@/state/store';
import { addDays, fullDate, hm, parseHM, todayISO, weekOf } from '@/state/time';
import { Button, Chip, Field, Gap, IconButton, Muted, Row, Screen, Section, Sheet, Toggle, TopBar, Txt } from '@/ui/components';
import { Hora } from '@/ui/Hora';
import { WeekStrip } from '@/ui/WeekStrip';
import { colors } from '@/ui/theme';

const Tag = ({ text }: { text: string }) => <Muted size={13}>{text}</Muted>;

export default function Agenda() {
  const today = todayISO();
  const [day, setDay] = useState(today);
  const events = useList('events');
  const blocks = useStore((s) => s.data.blocks[day]?.blocks) ?? [];
  const settings = useStore((s) => s.data.settings.main);
  const put = useStore((s) => s.put);
  const remove = useStore((s) => s.remove);
  const toast = useStore((s) => s.showToast);
  const [adding, setAdding] = useState(false);
  const [edit, setEdit] = useState<AgendaEvent | null>(null);
  const [week, setWeek] = useState(0);
  const [cfg, setCfg] = useState(false);
  const [title, setTitle] = useState('');
  const [start, setStart] = useState('18:00');
  const [end, setEnd] = useState('18:30');
  const [daily, setDaily] = useState(false);
  const [url, setUrl] = useState(settings?.icalUrl ?? '');
  const [busy, setBusy] = useState(false);
  // Agenda externa ligada se atualiza ao abrir, no máximo a cada 6 horas.
  const stale = !!settings?.icalEnabled && !!settings.icalUrl && Date.now() - (settings.icalLastSync ?? 0) > 6 * 3600000;
  useEffect(() => { if (stale && settings?.icalUrl) void sync(settings.icalUrl, true); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!settings) return null;

  const list = eventsForDay(day, events);
  const pyre = blocks.filter((b) => b.kind === 'treino' || b.kind === 'estudo');
  type Row_ = { key: string; start: number; end: number; title: string; tags: React.ReactNode; pyre?: boolean; ev?: AgendaEvent };
  const rows: Row_[] = [
    ...list.map((e) => ({ key: e.id, start: minOfDay(e.start), end: minOfDay(e.end), title: e.title, ev: e,
      tags: <>{e.source === 'ical' ? <Tag text="Agenda externa · Só leitura" /> : <Tag text={e.daily ? 'Todo dia' : 'Só neste dia'} />}<Tag text="Bloqueia o horário" />{e.recurring && !e.daily ? <Tag text="Repete" /> : null}</> })),
    ...pyre.map((b) => ({ key: b.id, start: b.start, end: b.start + b.durationMin, title: b.title.replace(' — ', ' · '), pyre: true, tags: <Tag text="Planejado pelo PYRE" /> })),
  ].sort((a, b) => a.start - b.start);

  async function sync(from_: string, quiet = false) {
    const address = from_.trim();
    if (!settings) return;
    if (!address.startsWith('https://')) { toast('Use um endereço https.'); return; }
    setBusy(true);
    try {
      const { ics } = await fn.icalProxy(address);
      const from = new Date(); from.setHours(0, 0, 0, 0);
      const occ = expandEvents(parseIcs(ics), from.getTime() - 86400000, from.getTime() + 21 * 86400000, -new Date().getTimezoneOffset());
      for (const e of events.filter((x) => x.source === 'ical')) remove('events', e.id);
      for (const o of occ) put('events', { ...o, id: `ical-${o.uid}`.replace(/[^a-zA-Z0-9:_-]/g, '_'), source: 'ical' });
      put('settings', { ...settings, icalUrl: address, icalEnabled: true, icalLastSync: Date.now() });
      if (!quiet) toast(occ.length === 1 ? '1 evento importado.' : `${occ.length} eventos importados.`);
      setCfg(false);
    } catch (e) { if (!quiet) toast(e instanceof Error ? e.message : 'Não deu para ler a agenda.'); }
    finally { setBusy(false); }
  }

  const addLocal = () => {
    const s = parseHM(start); const e = parseHM(end);
    if (s === null || e === null || e <= s) { toast('O fim precisa ser depois do início.'); return; }
    const [y, m, d] = day.split('-').map(Number);
    const st = new Date(y, m - 1, d, Math.floor(s / 60), s % 60).getTime();
    const id = edit?.id ?? `loc-${Date.now().toString(36)}`;
    putWithUndo('events', { id, uid: id, title: title.trim(), start: st, end: st + (e - s) * 60000, recurring: daily, source: 'local', daily }, edit ? 'Compromisso atualizado.' : 'Compromisso criado.');
    setAdding(false);
  };
  const open = (ev?: AgendaEvent) => {
    setEdit(ev ?? null); setTitle(ev?.title ?? ''); setDaily(!!ev?.daily);
    setStart(ev ? hm(minOfDay(ev.start)) : '18:00'); setEnd(ev ? hm(minOfDay(ev.end)) : '18:30'); setAdding(true);
  };
  const erase = () => { if (!edit) return; const ev = events.find((x) => x.id === edit.id); setAdding(false); remove('events', edit.id); toast('Compromisso apagado.', () => { if (ev) put('events', ev); }); };
  const go = (n: number) => { setWeek(week + n); setDay(week + n === 0 ? today : weekOf(addDays(today, (week + n) * 7))[0]); };

  const minsAgo = settings.icalLastSync ? Math.round((Date.now() - settings.icalLastSync) / 60000) : null;

  return (
    <Screen>
      <TopBar scene="agenda" title="Agenda" onBack={() => goBack('/planejamento')} right={<>
        <IconButton name="settings-outline" label="Conectar agenda externa" onPress={() => setCfg(true)} />
        <Button title="Novo" icon="add" variant="light" small onPress={() => open()} />
      </>} />
      <Row style={{ gap: 0 }}>
        <IconButton name="chevron-back" label="Semana anterior" onPress={() => go(-1)} />
        <View style={{ flex: 1 }}><WeekStrip days={weekOf(addDays(today, week * 7))} today={today} selected={day} onSelect={setDay} /></View>
        <IconButton name="chevron-forward" label="Próxima semana" onPress={() => go(1)} />
      </Row>
      <Section title={day === today ? `Hoje, ${fullDate(day)}` : fullDate(day)} />
      {rows.length === 0 ? <Muted>Sem compromissos.</Muted> : rows.map((r) => (
        <Pressable key={r.key} style={{ paddingVertical: 14, borderBottomWidth: 1, borderColor: colors.border }} accessibilityRole={r.ev?.source === 'local' ? 'button' : undefined} accessibilityLabel={r.ev?.source === 'local' ? `Editar ${r.title}` : undefined} disabled={r.ev?.source !== 'local'}
          onPress={r.ev?.source === 'local' ? () => open(r.ev) : undefined}>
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
          <Muted style={{ flex: 1 }} size={14} num>{settings.icalUrl ? `Agenda externa ${settings.icalEnabled ? 'ligada' : 'pausada'}${minsAgo !== null ? ` · atualizada há ${minsAgo < 60 ? `${minsAgo} min` : minsAgo < 1440 ? `${Math.round(minsAgo / 60)} h` : `${Math.round(minsAgo / 1440)} d`}` : ''}` : 'Google, Outlook ou iCloud podem aparecer aqui'}</Muted>
          {settings.icalUrl ? <Toggle label="Agenda externa" value={settings.icalEnabled} onChange={(v) => { if (v) return void sync(settings.icalUrl!); put('settings', { ...settings, icalEnabled: false }); events.filter((e) => e.source === 'ical').forEach((e) => remove('events', e.id)); }} /> : <Button title="Conectar" small variant="light" onPress={() => setCfg(true)} />}
        </Row>
      </View>
      <Sheet visible={adding} onClose={() => setAdding(false)}>
        <Txt size={20} weight="semibold">{edit ? 'Editar compromisso' : 'Novo compromisso'}</Txt>
        <Gap />
        <Field value={title} onChangeText={setTitle} placeholder="Título" autoFocus />
        <Gap h={8} />
        <View style={{ gap: 8 }}><Hora label="Começa às" value={start} onChange={setStart} step={5} /><Hora label="Termina às" value={end} onChange={setEnd} step={5} /></View>
        <Row style={{ gap: 8, marginTop: 10 }}><Chip label="Só neste dia" active={!daily} onPress={() => setDaily(false)} /><Chip label="Todo dia" active={daily} onPress={() => setDaily(true)} /></Row>
        <Muted size={13} style={{ marginTop: 10 }}>O PYRE não marca nada em cima deste horário.</Muted>
        <Gap h={14} />
        <Button title={edit ? 'Salvar' : 'Criar'} disabled={!title.trim()} onPress={addLocal} />
        {edit ? <Button title="Apagar" variant="ghost" style={{ marginTop: 8 }} onPress={erase} /> : null}
      </Sheet>
      <Sheet visible={cfg} onClose={() => setCfg(false)}>
        <Txt size={20} weight="semibold">Agenda externa</Txt>
        <Muted style={{ marginTop: 4 }}>Cole o endereço iCal secreto do seu calendário (Google, Outlook ou iCloud). O PYRE só lê, não muda nada.</Muted>
        <Gap />
        <Field value={url} onChangeText={setUrl} placeholder="https://.../basic.ics" />
        {!apiConfigured() ? <Muted size={13} style={{ marginTop: 8 }}>Precisa de conta e internet.</Muted> : null}
        <Gap h={14} />
        <Button title="Sincronizar agora" loading={busy} onPress={() => void sync(url)} disabled={!url.trim()} />
      </Sheet>
    </Screen>
  );
}
