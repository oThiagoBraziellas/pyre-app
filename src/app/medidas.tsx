import React, { useState } from 'react';
import { View } from 'react-native';
import type { Measure } from '@/state/models';
import { waistRatio } from '@/engines';
import { putWithUndo, useList, useStore } from '@/state/store';
import { fmt1, todayISO } from '@/state/time';
import { LineChart } from '@/ui/charts';
import { Button, Card, Field, Gap, Muted, Row, Screen, Sheet, TopBar, Txt } from '@/ui/components';
import { PyreEmpty } from '@/ui/mascot';
import { goBack } from '@/ui/nav';
import { colors } from '@/ui/theme';

type Part = keyof Measure['cm'];
const PARTS: [Part, string][] = [['cintura', 'Cintura'], ['quadril', 'Quadril'], ['peito', 'Peito'], ['braco', 'Braço'], ['coxa', 'Coxa'], ['panturrilha', 'Panturrilha']];

export default function Medidas() {
  const list = useList('measures').sort((a, b) => a.date.localeCompare(b.date));
  const height = useStore((s) => s.data.profile.me?.heightCm);
  const waist = [...list].reverse().find((m) => m.cm.cintura)?.cm.cintura;
  const ratio = waist && height ? waistRatio(waist, height) : null;
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<Record<Part, string>>>({});
  const values = Object.entries(draft).filter(([, v]) => v?.trim()).map(([k, v]) => [k, Number(v!.replace(',', '.'))] as [Part, number]);
  const valid = values.length > 0 && values.every(([, v]) => v >= 10 && v <= 250);
  const start = () => { setDraft({}); setOpen(true); };
  return (
    <Screen footer={<Button title="Anotar medidas" icon="add" onPress={start} />}>
      <TopBar scene="balanca" title="Medidas" note="Em centímetros, sempre no mesmo ponto do corpo" onBack={() => goBack('/evolucao')} />
      {!list.length ? <PyreEmpty move="balanca">A fita métrica mostra mudanças que a balança não vê. Uma vez por mês já basta.</PyreEmpty> : PARTS.map(([k, label]) => {
        const points = list.flatMap((m) => m.cm[k] !== undefined ? [m.cm[k]!] : []);
        if (!points.length) return null;
        const last = points[points.length - 1]; const diff = last - points[0];
        return <Card key={k} style={{ marginBottom: 12 }}><Row><View style={{ flex: 1 }}><Muted>{label}</Muted><Txt size={34} weight="bold" num>{fmt1(last)}<Muted size={16}> cm</Muted></Txt></View>
          {points.length > 1 ? <Txt weight="semibold" num color={colors.textMuted}>{diff > 0 ? '+' : diff < 0 ? '−' : ''}{fmt1(Math.abs(diff))} cm</Txt> : null}</Row>
          {points.length > 1 ? <LineChart values={points.slice(-12)} height={110} /> : null}</Card>;
      })}
      {ratio ? <Card style={{ marginBottom: 12 }}><Muted>Cintura pela altura</Muted><Txt size={34} weight="bold" num>{ratio.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</Txt><Muted size={14}>{ratio < 0.5 ? 'Abaixo de 0,5, a referência para adultos.' : 'A referência para adultos é abaixo de 0,5. Se quiser, converse com um profissional.'}</Muted></Card> : null}
      <Sheet visible={open} onClose={() => setOpen(false)}>
        <Txt size={24} weight="bold">Medidas de hoje</Txt><Muted size={14}>Preencha só o que mediu.</Muted><Gap />
        <Row style={{ flexWrap: 'wrap', gap: 12 }}>{PARTS.map(([k, label]) => <View key={k} style={{ flexGrow: 1, flexBasis: '45%' }}><Muted size={14} style={{ marginBottom: 6 }}>{label}</Muted><Field label={label} value={draft[k] ?? ''} onChangeText={(v) => setDraft({ ...draft, [k]: v })} placeholder="cm" keyboardType="decimal-pad" /></View>)}</Row><Gap h={16} />
        <Button title="Salvar" disabled={!valid} onPress={() => { const date = todayISO(); putWithUndo('measures', { id: date, date, cm: { ...list.find((m) => m.id === date)?.cm, ...Object.fromEntries(values) } }, 'Medidas anotadas.'); setOpen(false); }} />
      </Sheet>
    </Screen>
  );
}
