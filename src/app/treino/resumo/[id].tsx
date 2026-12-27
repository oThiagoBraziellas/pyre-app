import React from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { newRecords } from '@/engines';
import { amount } from '@/state/catalog';
import type { Session } from '@/state/models';
import { useStore } from '@/state/store';
import { fmt1, fmtInt, mmss, todayISO } from '@/state/time';
import { Button, Gap, type IconName, Muted, Row, Screen, Section, Tile, Txt } from '@/ui/components';
import { ExerciseThumb, ThumbStack } from '@/ui/figure';
import { PyreSays } from '@/ui/mascot';
import { Palco } from '@/ui/Palco';
import { Reveal, useCount } from '@/ui/motion';
import { colors } from '@/ui/theme';

const Stat = ({ icon, label, value, format, note }: { icon: IconName; label: string; value: number; format: (n: number) => string; note?: string }) =>
  <Tile icon={icon} title={label} value={format(useCount(value, 1100))} note={note} />;

export default function Resumo() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useStore((st) => st.data.sessions[id]);
  const tpl = useStore((st) => (s ? st.data.templates[s.templateId] : undefined));
  const sessions = useStore((st) => st.data.sessions);
  const food = useStore((st) => st.data.settings.main?.modules.dieta ? st.data.profile.me?.weightKg : undefined);
  if (!s || !s.metrics) return <Screen><Muted>Sessão não encontrada.</Muted></Screen>;
  const m = s.metrics;
  const records = newRecords(s.sets, Object.values(sessions).filter((x) => x.endedAt && x.startedAt < s.startedAt).flatMap((x) => x.sets));
  const notes = (s as Session & { notes?: string }).notes;
  return (
    <Screen footer={<Button title="Concluir e voltar" onPress={() => router.replace('/treino')} />}>
      <Palco move={records.length ? 'barra-fixa' : 'vencer'} art={210} titleSize={46} title={records.length ? 'Novo recorde' : 'Treino concluído'} style={{ marginTop: 12 }}
        note={`${s.title ?? tpl?.title ?? 'Treino'} · ${s.date.split('-').reverse().join('/')}${s.adjusted ? ' · ajustado' : ''}`} />
      {food && s.date === todayISO() ? <PyreSays style={{ marginTop: 12 }} mood="feliz" onPress={() => router.push('/dieta/registrar')} note="Estimativa geral de 0,3 g por kg. Não substitui orientação profissional.">{`Referência de proteína por refeição: cerca de ${Math.round(food * 0.3)} g`}</PyreSays> : null}
      <Gap />
      {notes ? <><Txt>{notes}</Txt><Gap /></> : null}
      <Reveal i={2}><Row style={{ gap: 12, alignItems: 'stretch' }}>
        <Stat icon="time" label="Duração" value={m.durationSec} format={(n) => mmss(Math.round(n))} />
        <Stat icon="barbell" label="Carga total" value={m.volumeKg} format={(n) => `${fmtInt(n)} kg`}
          note={m.volumeDeltaKg ? `${m.volumeDeltaKg > 0 ? '+' : '−'}${fmtInt(Math.abs(m.volumeDeltaKg))} kg que na última` : undefined} />
      </Row></Reveal>
      <Gap />
      <Reveal i={4}><Row style={{ gap: 12, alignItems: 'stretch' }}>
        <Stat icon="layers" label="Séries" value={m.setsDone} format={(n) => `${Math.round(n)} de ${m.setsPlanned}`} />
        <Stat icon="flame" label="Gasto estimado" value={m.kcalEst} format={(n) => `~${fmtInt(n)} kcal`} />
      </Row></Reveal>
      <Gap h={18} /><Row style={{ justifyContent: 'center' }}><ThumbStack names={[...new Set(s.sets.filter((x) => x.done).map((x) => x.name))]} size={56} max={5} /></Row>
      {records.length ? <><Section title={records.length === 1 ? 'Recorde novo' : `${records.length} recordes novos`} />
        {records.map((r) => <Row key={r.name} style={{ gap: 12, minHeight: 72, borderBottomWidth: 1, borderColor: colors.border }}>
          <ExerciseThumb name={r.name} size={56} />
          <View style={{ flex: 1 }}><Txt weight="semibold">{r.name}</Txt><Muted size={13} num>antes: {r.previous.weightKg ? `${fmt1(r.previous.weightKg)} kg × ` : ''}{amount(r.name, r.previous.reps, !!r.previous.weightKg)}</Muted></View>
          <Txt size={20} num color={colors.accentSoft}>{r.best.weightKg ? `${fmt1(r.best.weightKg)} kg × ` : ''}{amount(r.name, r.best.reps, !!r.best.weightKg)}</Txt>
        </Row>)}</> : null}
      {s.date === todayISO() ? <><Gap h={18} /><Button title="Publicar" icon="camera" variant="ghost" onPress={() => router.push('/publicar?kind=treino' as never)} /></> : null}
      <Section title="Mudanças de carga" />
      {m.highlights.length === 0 ? <Muted>A comparação aparece a partir do segundo treino desta ficha.</Muted> : m.highlights.slice(0, 4).map((h) => (
        <Row key={h.exerciseId} style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.border }}>
          <Txt style={{ flex: 1 }}>{h.name}</Txt>
          <Txt weight="semibold" num color={h.deltaKg > 0 ? colors.text : colors.textMuted}>{h.deltaKg > 0 ? '+' : ''}{h.deltaKg} kg</Txt>
        </Row>
      ))}
    </Screen>
  );
}
