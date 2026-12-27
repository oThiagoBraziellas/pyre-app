import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Redirect } from 'expo-router';
import { goBack } from '@/ui/nav';
import type { Block } from '@/engines/types';
import { workOn } from '@/engines/routine';
import { carrySlots } from '@/engines/schedule';
import { previewDayPlan } from '@/state/plan';
import { contextAt } from '@/state/contextDay';
import { applyWithUndo, useStore } from '@/state/store';
import { addDays, hm } from '@/state/time';
import { Button, Gap, Icon, Muted, Row, Toggle, Txt } from '@/ui/components';
import { useDayPlan, useNow } from '@/ui/hooks';
import { colors, radius } from '@/ui/theme';

// Remarca o que sobrou do dia com a mesma conta da sugestão das outras telas e só aplica após confirmação.
export default function Replan() {
  const now = useNow();
  const date = now.date;
  useDayPlan(date);
  const data = useStore((s) => s.data);
  const live = useMemo(() => contextAt(data, new Date(), true), [data, now.min, now.date]);
  const [moveTomorrow, setMoveTomorrow] = useState<Record<string, boolean>>({});
  const tomorrowIso = addDays(date, 1);
  if (!live) return <Redirect href="/hoje" />;
  const { plan, settings, changes, left, warnings } = live;
  const close = () => goBack();
  // Refeição cuja janela já passou não viaja para a noite.
  const missedMeals = plan.blocks.filter((b) => b.kind === 'refeicao' && b.status === 'pendente' && b.start + b.durationMin + 60 <= now.min);
  const tomorrow = left.length ? previewDayPlan(tomorrowIso) : null;
  const candidates = plan.blocks.filter((b) => left.some((o) => o.id === b.id));
  const slots = tomorrow ? carrySlots(tomorrow.blocks, candidates, workOn(settings, tomorrowIso), settings.wakeMin, settings.bedtimeMin, moveTomorrow) : new Map<string, Block>();
  const moved = [...slots].filter(([id]) => moveTomorrow[id] !== false);
  const nothing = !changes.length && !missedMeals.length && !moved.length;

  const apply = () => {
    const s = useStore.getState();
    const fresh = contextAt(s.data, new Date(), true);
    if (s.data.blocks[date] !== plan || s.data.blocks[tomorrowIso] !== data.blocks[tomorrowIso] || JSON.stringify(fresh?.result) !== JSON.stringify(live.result)) return s.showToast('Seu dia mudou. Confira de novo antes de aplicar.');
    const skip = new Set([...missedMeals.map((b) => b.id), ...moved.map(([id]) => id)]);
    const today = { ...live.result, blocks: live.result.blocks.map((b) => (skip.has(b.id) ? { ...b, status: 'pulado' as const } : b)) };
    const next = tomorrow && moved.length ? { ...tomorrow, blocks: [...tomorrow.blocks, ...moved.map(([, b]) => b)].sort((a, b) => a.start - b.start) } : null;
    void applyWithUndo([{ c: 'blocks', item: today }, ...(next ? [{ c: 'blocks' as const, item: next }] : [])], next ? 'Hoje e amanhã atualizados.' : 'Plano de hoje atualizado.').then((ok) => { if (ok) goBack(); });
  };

  return (
    <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'flex-end' }}>
      <Pressable style={{ flex: 1 }} onPress={close} accessibilityLabel="Fechar" />
      <View style={{ backgroundColor: colors.surface2, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, width: '100%', maxWidth: 560, alignSelf: 'center', padding: 22, maxHeight: '86%' }}>
        <View style={{ alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong, marginBottom: 18 }} />
        <ScrollView>
          <Txt size={24} weight="semibold" accessibilityRole="header">Remarcar o dia</Txt>
          <Muted size={15} style={{ marginTop: 6 }}>{nothing ? 'Nada precisa mudar de horário hoje.' : 'Trabalho, sono e compromissos ficam onde estão. Vale só para hoje.'}</Muted>
          {warnings.map((w) => <Muted key={w} size={14} style={{ marginTop: 10 }}>{w}</Muted>)}
          <Gap h={16} />
          {changes.map(({ before, after, why }) => (
            <View key={after.id} style={{ paddingVertical: 14, borderBottomWidth: 1, borderColor: colors.border }}>
              <Row style={{ gap: 6 }}>
                <Txt weight="semibold" style={{ flex: 1 }} numberOfLines={1}>{after.title.replace(' — ', ' · ')}</Txt>
                <Txt num color={colors.textDim} accessibilityLabel={`Antes: ${hm(before.start)}`} style={{ textDecorationLine: 'line-through' }}>{hm(before.start)}</Txt>
                <Icon name="arrow-forward" size={14} color={colors.textDim} />
                <Txt num weight="semibold" size={17} accessibilityLabel={`Depois: ${hm(after.start)}`}>{' '}{hm(after.start)}</Txt>
              </Row>
              <Muted size={14} num>{after.durationMin !== before.durationMin ? `${after.durationMin} min em vez de ${before.durationMin}. ` : ''}{why}</Muted>
            </View>
          ))}
          {missedMeals.length ? (
            <Muted size={14} style={{ marginVertical: 12 }}>{missedMeals.map((m) => m.title).join(', ')}: o horário passou. {missedMeals.length > 1 ? 'Saem' : 'Sai'} do plano de hoje, e você ainda pode registrar o que comeu.</Muted>
          ) : null}
          {left.length ? (<>
            <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 14 }} />
            <Txt size={17} weight="semibold">Não coube hoje. Mover para amanhã?</Txt>
            <Gap h={10} />
            {left.map((o) => (
              <View key={o.id} style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.border }}>
                <Row>
                  <View style={{ flex: 1 }}><Txt weight="semibold">{o.title.replace(' — ', ' · ')}</Txt><Muted size={13}>{slots.has(o.id) ? `Amanhã às ${hm(slots.get(o.id)!.start)}` : `${o.why} Amanhã também não tem lugar. Continua no plano de hoje.`}</Muted></View>
                  {slots.has(o.id) && <Toggle label={`Mover ${o.title} para amanhã`} value={moveTomorrow[o.id] ?? true} onChange={(v) => setMoveTomorrow((x) => ({ ...x, [o.id]: v }))} />}
                </Row>
              </View>
            ))}
          </>) : null}
        </ScrollView>
        <Row style={{ gap: 12, marginTop: 16 }}>
          <Button title="Cancelar" variant="outline" onPress={close} flex />
          <Button title="Aplicar" onPress={apply} flex disabled={nothing} />
        </Row>
      </View>
    </View>
  );
}
