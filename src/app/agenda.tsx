import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { goBack } from '@/ui/nav';
import { cycles, cycleOf, shiftMinutes, labels, localTime, type Cycle } from '@/engines/schedule';
import { expandEvents, parseIcs } from '@/engines';
import { apiConfigured, fn } from '@/integration/api';
import type { AgendaEvent } from '@/state/models';
import { eventsForDay, minOfDay, previewDayPlan } from '@/state/plan';
import { applyWithUndo, putWithUndo, saveAll, useList, useStore } from '@/state/store';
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
  useStore((s) => s.data.blocks[day]);
  const blocks = previewDayPlan(day)?.blocks ?? [];
  const settings = useStore((s) => s.data.settings.main);
  const toast = useStore((s) => s.showToast);
  const [adding, setAdding] = useState(false);
  const [edit, setEdit] = useState<AgendaEvent | null>(null);
  const [occurrence, setOccurrence] = useState(today);
  const [week, setWeek] = useState(0);
  const { conectar } = useLocalSearchParams<{ conectar?: string }>();
  const [cfg, setCfg] = useState(conectar === '1');
  const [title, setTitle] = useState('');
  const [start, setStart] = useState('18:00');
  const [end, setEnd] = useState('18:30');
  const [cycle, setCycle] = useState<Cycle>('once');
  // Numa série, a mudança pode valer só para o dia aberto.
  const [only, setOnly] = useState<{ date: string; whole: boolean } | null>(null);
  const anchor = only ? only.date : edit ? todayISO(new Date(edit.start)) : day;
  const shift = shiftMinutes(cycle);
  const begin = parseHM(start) ?? 0;
  const length = shift || ((parseHM(end) ?? begin) - begin + 1440) % 1440 || (only?.whole ? 1440 : 0);
  const finish = begin + length;
  const next = cycles[cycle];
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
    ...list.map((e) => ({ key: e.id + ':' + e.start, start: e.fromMin, end: e.toMin, title: e.title, ev: e,
      tags: <>{e.source === 'ical' ? <Tag text="Agenda externa · Só leitura" /> : <Tag text={labels[cycleOf(e)]} />}<Tag text="Bloqueia o horário" />{e.continued ? <Tag text="Desde ontem" /> : null}</> })),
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
      const fresh = new Map(occ.map((o) => { const id = `ical-${o.uid}`.replace(/[^a-zA-Z0-9:_-]/g, '_').slice(-200); return [id, { ...o, id, source: 'ical' as const }]; }));
      // Leitura inteira ou nada: uma falha no meio não deixa a agenda pela metade.
      const { events: saved, settings: prefs } = useStore.getState().data;
      await saveAll([
        ...Object.values(saved).filter((x) => x.source === 'ical' && !fresh.has(x.id)).map((x) => ({ c: 'events' as const, id: x.id, drop: true as const })),
        ...[...fresh.values()].filter((e) => (['title', 'start', 'end', 'recurring'] as const).some((k) => saved[e.id]?.[k] !== e[k])).map((item) => ({ c: 'events' as const, item })),
        { c: 'settings', item: { ...prefs.main, icalUrl: address, icalEnabled: true, icalLastSync: Date.now() } },
      ]);
      if (!quiet) toast(occ.length === 1 ? '1 evento importado.' : `${occ.length} eventos importados.`);
      setCfg(false);
    } catch (e) { if (!quiet) toast(e instanceof Error ? e.message : 'Não deu para ler a agenda.'); }
    finally { setBusy(false); }
  }

  const addLocal = () => {
    if (!length || !title.trim()) return;
    if (edit && only) {
      const id = `loc-${Date.now().toString(36)}`;
      void applyWithUndo([{ c: 'events', item: { ...edit, skip: [...(edit.skip ?? []), only.date] } },
        { c: 'events', item: { id, uid: id, title: title.trim(), start: localTime(anchor, begin), end: localTime(anchor, finish), recurring: false, source: 'local', cycle: 'once' } }], 'Mudou só neste dia. A série continua igual.');
      return setAdding(false);
    }
    const id = edit?.id ?? `loc-${Date.now().toString(36)}`;
    putWithUndo('events', { ...(edit?.skip ? { skip: edit.skip } : null), id, uid: id, title: title.trim(), start: localTime(anchor, begin),
      end: localTime(anchor, finish), recurring: !!next, source: 'local', daily: cycle === 'daily', cycle },
      edit ? 'Compromisso atualizado.' : 'Compromisso criado.');
    setAdding(false);
  };
  const open = (at?: AgendaEvent) => {
    const ev = events.find(e => e.id === at?.id);
    setEdit(ev ?? null); setTitle(ev?.title ?? ''); setCycle(cycleOf(ev)); setOnly(null);
    if (ev && at && cycleOf(ev) !== 'once') setScope(ev, todayISO(new Date(at.start)));
    setStart(ev ? hm(minOfDay(ev.start)) : '18:00'); setEnd(ev ? hm(minOfDay(ev.end)) : '18:30'); setAdding(true);
  };
  const setScope = (ev: AgendaEvent, date: string | null) => {
    const c = cycleOf(ev); const from = minOfDay(ev.start); const len = shiftMinutes(c);
    setOccurrence(date ?? occurrence);
    setOnly(date ? { date, whole: len === 1440 } : null);
    setCycle(date ? 'once' : c); setStart(hm(from)); setEnd(date && len ? hm((from + len) % 1440) : hm(minOfDay(ev.end)));
  };
  const erase = () => {
    if (!edit) return;
    if (only) { setAdding(false); void applyWithUndo([{ c: 'events', item: { ...edit, skip: [...(edit.skip ?? []), only.date] } }], 'Retirado só deste dia.'); return; }
    const ev = events.find((x) => x.id === edit.id); setAdding(false); if (ev) void applyWithUndo([{ c: 'events', id: ev.id, drop: true }], edit.recurring ? 'Série apagada.' : 'Compromisso apagado.');
  };
  const go = (n: number) => { setWeek(week + n); setDay(week + n === 0 ? today : weekOf(addDays(today, (week + n) * 7))[0]); };

  const minsAgo = settings.icalLastSync ? Math.round((Date.now() - settings.icalLastSync) / 60000) : null;

  return (
    <Screen>
      <TopBar title="Agenda" onBack={() => goBack('/planejamento')} right={<>
        <IconButton name="settings-outline" label="Conectar agenda externa" onPress={() => setCfg(true)} />
        <Button title="Novo" icon="add" variant="light" small onPress={() => open()} />
      </>} />
      <Row style={{ gap: 0 }}>
        <IconButton name="chevron-back" label="Semana anterior" onPress={() => go(-1)} />
        <View style={{ flex: 1 }}><WeekStrip days={weekOf(addDays(today, week * 7))} today={today} selected={day} onSelect={setDay} /></View>
        <IconButton name="chevron-forward" label="Próxima semana" onPress={() => go(1)} />
      </Row>
      <Section title={day === today ? `Hoje, ${fullDate(day)}` : fullDate(day)} />
      {rows.length === 0 ? <View style={{ gap: 8, backgroundColor: colors.surface, padding: 18, borderRadius: 16 }}>
        <Txt size={18} weight="semibold">Dia sem compromissos</Txt>
        <Muted>Trabalha por turnos? Marque o primeiro plantão e as próximas datas aparecem sozinhas.</Muted>
        <Button title="Adicionar plantão" variant="outline" small onPress={() => { open(); setTitle('Plantão'); setCycle('12x36'); setStart('07:00'); }} />
      </View> : rows.map((r) => (
        <Pressable key={r.key} style={{ paddingVertical: 14, borderBottomWidth: 1, borderColor: colors.border }} accessibilityRole={r.ev?.source === 'local' ? 'button' : undefined} accessibilityLabel={r.ev?.source === 'local' ? `Editar ${r.title}` : undefined} disabled={r.ev?.source !== 'local'}
          onPress={r.ev?.source === 'local' ? () => open(r.ev) : undefined}>
          <Row style={{ alignItems: 'flex-start', gap: 14 }}>
            <View style={{ width: 62 }}><Txt weight="semibold" num>{hm(r.start)}</Txt><Muted num size={14}>– {r.end === 1440 ? '24:00' : hm(r.end)}</Muted></View>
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
          {settings.icalUrl ? <Toggle label="Agenda externa" value={settings.icalEnabled} onChange={(v) => { if (v) return void sync(settings.icalUrl!); void applyWithUndo([{ c: 'settings', item: { ...settings, icalEnabled: false } }, ...events.filter((e) => e.source === 'ical').map((e) => ({ c: 'events' as const, id: e.id, drop: true as const }))], 'Agenda externa pausada.'); }} /> : <Button title="Conectar" small variant="light" onPress={() => setCfg(true)} />}
        </Row>
      </View>
      <Sheet visible={adding} onClose={() => setAdding(false)}>
        <Txt size={20} weight="semibold">{edit ? 'Editar compromisso' : 'Novo compromisso'}</Txt>
        <Gap />
        <Field value={title} onChangeText={setTitle} placeholder="Título" autoFocus />
        <Gap h={8} />
        {edit && cycleOf(edit) !== 'once' ? <Row style={{ gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
          <Chip label={`Só ${fullDate(occurrence)}`} active={!!only} onPress={() => setScope(edit, occurrence)} /><Chip label="Toda a série" active={!only} onPress={() => setScope(edit, null)} />
        </Row> : null}
        {only ? null : <Row style={{ gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
          {(Object.keys(cycles) as Cycle[]).map(c => <Chip key={c} label={labels[c]} active={cycle === c} onPress={() => {
            if (shift && !shiftMinutes(c)) setEnd(hm(begin + (shift === 1440 ? 60 : shift)));
            setCycle(c);
          }} />)}
        </Row>}
        <View style={{ gap: 8 }}>
          <Hora label="Início" value={start} onChange={setStart} step={shift ? 15 : 5} />
          {!shift && <Hora label="Fim" value={end} onChange={setEnd} step={5} />}
        </View>
        <View style={{ marginTop: 12, padding: 14, gap: 6, borderRadius: 14, backgroundColor: colors.surface2 }}>
          <Txt weight="semibold" color={colors.accentSoft}>{fullDate(anchor)} · {start} – {hm(finish)}{finish >= 1440 ? ' (+1 dia)' : ''}</Txt>
          {!length ? <Muted>Escolha um horário de término diferente do início.</Muted> : next ?
            <Muted>Próximos inícios em {[1,2,3].map(n => addDays(anchor, n * next).slice(5).split('-').reverse().join('/')).join(' · ')}</Muted> : null}
          {edit && cycleOf(edit) !== 'once' ? <Muted>{only ? 'Os outros dias da série não mudam.' : 'Muda todos os dias da série.'}</Muted> : null}
          {!!shift && settings.work && <Muted size={13}>O horário fixo de trabalho também está ativo. Se trabalha só por escala, retire em Configurações, Minha rotina.</Muted>}
        </View>
        <Gap h={14} />
        <Button title={edit ? 'Salvar' : 'Criar'} disabled={!title.trim() || !length} onPress={addLocal} />
        {edit ? <Button title={only ? 'Apagar só este dia' : cycleOf(edit) !== 'once' ? 'Apagar a série' : 'Apagar'} variant="ghost" style={{ marginTop: 8 }} onPress={erase} /> : null}
      </Sheet>
      <Sheet visible={cfg} onClose={() => setCfg(false)}>
        <Txt size={20} weight="semibold">Agenda externa</Txt>
        <Muted style={{ marginTop: 4 }}>Cole o endereço iCal secreto do seu calendário (Google, Outlook ou iCloud). O PYRE só lê, não muda nada.</Muted>
        <Gap />
        <Field value={url} onChangeText={setUrl} placeholder="https://.../basic.ics" />
        {!apiConfigured() ? <Muted size={13} style={{ marginTop: 8 }}>Precisa de conta e internet.</Muted> : null}
        <Gap h={14} />
        <Button title={settings.icalUrl ? 'Salvar e atualizar' : 'Conectar'} loading={busy} onPress={() => void sync(url)} disabled={!url.trim()} />
        {settings.icalUrl ? <Button title="Desconectar" variant="danger" style={{ marginTop: 10 }} disabled={busy} onPress={() => {
          setCfg(false); setUrl('');
          void applyWithUndo([{ c: 'settings', item: { ...settings, icalUrl: null, icalEnabled: false, icalLastSync: null } }, ...events.filter((e) => e.source === 'ical').map((e) => ({ c: 'events' as const, id: e.id, drop: true as const }))], 'Agenda externa desconectada.');
        }} /> : null}
      </Sheet>
    </Screen>
  );
}
