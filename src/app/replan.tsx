import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { goBack } from '@/ui/nav';
import { replan } from '@/engines';
import { ensureDayPlan } from '@/state/plan';
import { putWithUndo, useStore } from '@/state/store';
import { addDays, hm, nowMin, todayISO } from '@/state/time';
import { Button, Gap, Icon, Muted, Row, Toggle, Txt } from '@/ui/components';
import { colors, radius } from '@/ui/theme';

// Replanejamento do restante do dia: mostra Antes → Novo e só aplica após confirmação (P3).
export default function Replan() {
  const date = todayISO();
  const plan = useStore((s) => s.data.blocks[date]);
  const settings = useStore((s) => s.data.settings.main);
  // Refeições cuja janela já passou não viajam para a noite: ficam como puladas.
  const now = nowMin();
  const missedMeals = useMemo(() => (plan?.blocks ?? []).filter((b) => b.kind === 'refeicao' && b.status === 'pendente' && b.start + b.durationMin + 60 <= now), [plan, now]);
  const result = useMemo(() => {
    if (!plan || !settings) return null;
    const missed = new Set(missedMeals.map((b) => b.id));
    // refeições futuras ficam no horário (intervalo do trabalho é janela de refeição)
    return replan(plan.blocks.map((b) => (missed.has(b.id) ? { ...b, status: 'pulado' as const } : b.kind === 'refeicao' ? { ...b, fixed: true } : b)), {
      work: settings.work ?? undefined, training: settings.training, bedtimeMin: settings.bedtimeMin, wakeMin: settings.wakeMin,
    }, now);
  }, [plan, settings, missedMeals, now]);
  const [moveTomorrow, setMoveTomorrow] = useState<Record<string, boolean>>({});

  if (!plan || !settings || !result) { goBack(); return null; }
  const close = () => goBack();

  const apply = () => {
    const s = useStore.getState();
    const overflowIds = new Set(result.overflow.map((o) => o.blockId));
    const original = new Map(plan.blocks.map((b) => [b.id, b]));
    const today = { ...plan, blocks: result.blocks.map((b) => ({ ...b, fixed: original.get(b.id)?.fixed ?? b.fixed, ...(overflowIds.has(b.id) ? { status: 'pulado' as const } : null) })) };
    putWithUndo('blocks', today, `${result.moves.length} blocos replanejados.`);
    const tomorrowIso = addDays(date, 1);
    const toMove = result.overflow.filter((o) => moveTomorrow[o.blockId] ?? true);
    if (toMove.length) {
      const tPlan = ensureDayPlan(tomorrowIso) ?? { id: tomorrowIso, blocks: [] };
      const moved = plan.blocks.filter((b) => toMove.some((o) => o.blockId === b.id)).map((b, i) => ({ ...b, id: `${b.id}-adiado`, start: settings.wakeMin + 30 + i * 60, status: 'pendente' as const }));
      s.put('blocks', { ...tPlan, blocks: [...tPlan.blocks.filter((b) => !moved.some((m) => m.id === b.id)), ...moved].sort((a, b) => a.start - b.start) });
    }
    close();
  };

  return (
    <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'flex-end' }}>
      <Pressable style={{ flex: 1 }} onPress={close} accessibilityLabel="Fechar" />
      <View style={{ backgroundColor: colors.surface2, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, width: '100%', maxWidth: 560, alignSelf: 'center', padding: 22, maxHeight: '86%' }}>
        <View style={{ alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong, marginBottom: 18 }} />
        <ScrollView>
          <Txt size={24} weight="semibold">Replanejar o restante do dia</Txt>
          <Muted size={15} style={{ marginTop: 6 }} num>
            {result.moves.length === 0 ? 'Nenhum bloco precisa mudar de horário.' : `${result.moves.length === 1 ? '1 bloco será movido' : `${result.moves.length} blocos serão movidos`} respeitando trabalho, sono (${hm(settings.bedtimeMin).replace(':', 'h')}) e eventos fixos.`}
          </Muted>
          <Gap h={16} />
          {result.moves.map((m) => (
            <View key={m.blockId} style={{ paddingVertical: 14, borderBottomWidth: 1, borderColor: colors.border }}>
              <Row style={{ gap: 6 }}>
                <Txt weight="semibold" style={{ flex: 1 }} numberOfLines={1}>{m.title.replace(' — ', ' · ')}</Txt>
                <Txt num color={colors.textDim} style={{ textDecorationLine: 'line-through' }}>{hm(m.before)}</Txt>
                <Icon name="arrow-forward" size={14} color={colors.textDim} />
                <Txt num weight="semibold" size={17}>{' '}{hm(m.after)}</Txt>
              </Row>
            </View>
          ))}
          {missedMeals.length ? (
            <Muted size={14} style={{ marginBottom: 10 }}>{missedMeals.map((m) => m.title).join(', ')}: horário passou, {missedMeals.length > 1 ? 'ficam marcadas' : 'fica marcada'} como pulada.</Muted>
          ) : null}
          {result.overflow.length ? (<>
            <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 14 }} />
            <Txt size={17} weight="semibold">Não coube hoje. Mover para amanhã?</Txt>
            <Gap h={10} />
            {result.overflow.map((o) => (
              <View key={o.blockId} style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.border }}>
                <Row>
                  <View style={{ flex: 1 }}><Txt weight="semibold">{o.title.replace(' — ', ' · ')}</Txt><Muted size={13}>Amanhã de manhã</Muted></View>
                  <Toggle label={`Mover ${o.title} para amanhã`} value={moveTomorrow[o.blockId] ?? true} onChange={(v) => setMoveTomorrow((x) => ({ ...x, [o.blockId]: v }))} />
                </Row>
              </View>
            ))}
          </>) : null}
        </ScrollView>
        <Row style={{ gap: 12, marginTop: 16 }}>
          <Button title="Cancelar" variant="outline" onPress={close} flex />
          <Button title="Aplicar" onPress={apply} flex disabled={!result.moves.length && !result.overflow.length && !missedMeals.length} />
        </Row>
      </View>
    </View>
  );
}
