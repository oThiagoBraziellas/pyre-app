// Peças das telas de ajuste. Abrir uma linha nunca muda um valor: a mudança só vale em Salvar ou no interruptor.
import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { syncNow } from '@/integration/sync';
import type { Weekday } from '@/engines/types';
import { useStore } from '@/state/store';
import { Button, Gap, ListItem, Muted, Press, Row, Sheet, Toggle, Txt, useTapFeedback } from './components';
import { colors, radius } from './theme';

export const DAYS: [Weekday, string, string][] = [[1, 'Seg', 'Segunda'], [2, 'Ter', 'Terça'], [3, 'Qua', 'Quarta'], [4, 'Qui', 'Quinta'], [5, 'Sex', 'Sexta'], [6, 'Sáb', 'Sábado'], [0, 'Dom', 'Domingo']];
export const daysLabel = (days: readonly number[]) => days.length === 7 ? 'todo dia'
  : days.length === 5 && [1, 2, 3, 4, 5].every((d) => days.includes(d)) ? 'seg a sex' : DAYS.filter(([d]) => days.includes(d)).map(([, s]) => s.toLowerCase()).join(', ') || 'nenhum dia';

export const ValueRow = ({ title, value, onPress }: { title: string; value?: string; onPress: () => void }) => <ListItem title={title} subtitle={value} onPress={onPress} />;

/** Interruptor que só fica no novo valor se a gravação der certo. */
export function SwitchRow({ label, note, value, onChange }: { label: string; note?: string; value: boolean; onChange: (v: boolean) => Promise<unknown> }) {
  const [error, setError] = useState(false);
  const busy = useRef(false);
  const change = async (v: boolean) => {
    if (busy.current) return;
    busy.current = true; setError(false);
    try { await onChange(v); } catch { setError(true); } finally { busy.current = false; }
  };
  return <View style={{ borderBottomWidth: 1, borderColor: colors.border, paddingVertical: 12 }}>
    <Row style={{ gap: 14, minHeight: 36 }}>
      <View style={{ flex: 1 }}><Txt weight="medium">{label}</Txt>{note ? <Muted size={13} num>{note}</Muted> : null}</View>
      <Toggle label={label} value={value} onChange={(v) => void change(v)} />
    </Row>
    {error ? <Txt accessibilityRole="alert" size={13} color={colors.danger} style={{ marginTop: 6 }}>Não deu para salvar. Toque para tentar de novo.</Txt> : null}
  </View>;
}

/** Folha com Cancelar e Salvar. `onSave` devolve um texto quando falta corrigir algo; se a gravação falhar, a edição continua na tela. */
export function EditSheet({ title, note, visible, onClose, onSave, saveLabel = 'Salvar', extra, children }: {
  title: string; note?: string; visible: boolean; onClose: () => void; onSave: () => string | void | Promise<string | void>; saveLabel?: string; extra?: React.ReactNode; children: React.ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(''); const [failed, setFailed] = useState(false);
  useEffect(() => { if (visible) { setError(''); setFailed(false); } }, [visible]);
  const save = async () => {
    setBusy(true); setError(''); setFailed(false);
    try { const fix = await onSave(); if (fix) setError(fix); else onClose(); }
    catch { setFailed(true); setError('Não deu para salvar. Suas mudanças continuam aqui.'); }
    finally { setBusy(false); }
  };
  return <Sheet visible={visible} onClose={onClose}>
    <ScrollView keyboardShouldPersistTaps="handled" style={{ flexShrink: 1 }}>
      <Txt size={22} weight="semibold" accessibilityRole="header">{title}</Txt>
      {note ? <Muted size={14} style={{ marginTop: 6 }}>{note}</Muted> : null}
      <Gap h={16} />{children}
    </ScrollView>
    {error ? <Txt accessibilityRole="alert" size={14} color={colors.danger} style={{ marginTop: 12 }}>{error}</Txt> : null}
    <Gap h={16} />
    <Row style={{ gap: 10 }}><Button title="Cancelar" variant="outline" flex disabled={busy} onPress={onClose} /><Button title={failed ? 'Tentar de novo' : saveLabel} flex loading={busy} onPress={() => void save()} /></Row>
    {extra}
  </Sheet>;
}

export function Choices<T extends string | number>({ items, value, onChange }: { items: readonly (readonly [T, string])[]; value: T; onChange: (v: T) => void }) {
  const tap = useTapFeedback();
  return <View accessibilityRole="radiogroup" style={{ gap: 8 }}>{items.map(([id, label]) => { const on = id === value; return (
    <Press key={String(id)} accessibilityRole="radio" aria-checked={on} onPress={() => { tap(); onChange(id); }}
      style={{ minHeight: 50, paddingHorizontal: 16, borderRadius: radius.md, justifyContent: 'center', backgroundColor: on ? colors.text : colors.surface3 }}>
      <Txt size={16} weight="semibold" num color={on ? colors.bg : colors.text}>{label}</Txt></Press>); })}</View>;
}
export function Picks<T extends string | number>({ items, value, onChange, max }: { items: readonly (readonly [T, string, string?])[]; value: readonly T[]; onChange: (v: T[]) => void; max?: number }) {
  const tap = useTapFeedback();
  return <Row style={{ gap: 8, flexWrap: 'wrap' }}>{items.map(([id, label, name]) => { const on = value.includes(id); return (
    <Press key={String(id)} accessibilityRole="checkbox" accessibilityLabel={name ?? label} aria-checked={on} aria-disabled={!on && !!max && value.length >= max}
      onPress={() => { if (!on && max && value.length >= max) return; tap(); onChange(on ? value.filter((x) => x !== id) : [...value, id]); }}
      style={{ minHeight: 46, minWidth: 46, paddingHorizontal: 12, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.text : colors.surface3 }}>
      <Txt size={15} weight="semibold" color={on ? colors.bg : colors.text}>{label}</Txt></Press>); })}</Row>;
}

/** Só aparece quando há algo parado de verdade. Funciona fora de Configurações. */
export function SyncNotice() {
  const { error, pending, offline } = useStore((s) => s.syncState);
  const toast = useStore((s) => s.showToast);
  const [busy, setBusy] = useState(false);
  if (!error || (offline && !pending)) return null;
  const retry = async () => { setBusy(true); const r = await syncNow(); setBusy(false); if (r.ok) toast(r.message); };
  const count = pending === 1 ? '1 registro' : `${pending} registros`;
  return <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.md, borderWidth: 1, borderColor: offline ? colors.borderStrong : colors.danger, marginBottom: 16 }}>
    <View style={{ flex: 1 }}><Txt weight="semibold" num>{offline ? `${count} esperando internet` : pending ? `${count} sem enviar` : 'Sincronização parada'}</Txt>
      <Muted size={13}>{offline ? 'Tudo está salvo neste aparelho.' : `${error} Tudo está salvo neste aparelho.`}</Muted></View>
    <Button title="Tentar de novo" variant="outline" small loading={busy} onPress={() => void retry()} />
  </View>;
}
