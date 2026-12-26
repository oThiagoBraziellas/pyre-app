import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { goBack } from '@/ui/nav';
import { nutrientsOf } from '@/engines';
import { useList, useStore } from '@/state/store';
import type { MealOption } from '@/engines/types';
import type { PlannedMeal } from '@/state/models';
import { fmtInt, hm, parseHM, todayISO } from '@/state/time';
import { Button, Card, Gap, Icon, Section, Muted, Row, Screen, Sheet, TopBar, Txt } from '@/ui/components';
import { Hora } from '@/ui/Hora';
import { colors } from '@/ui/theme';

// Plano semanal (o mesmo cardápio diário, ajustável por troca) e lista de compras derivada para 7 dias.
export default function Plano() {
  const plan = useList('mealplan').sort((a, b) => a.timeMin - b.timeMin);
  const goals = useStore((s) => s.data.settings.main?.goals);
  const [edit, setEdit] = useState<PlannedMeal | null>(null);
  const [time, setTime] = useState('08:00');
  const [choice, setChoice] = useState<MealOption | null>(null);
  const open = (m: PlannedMeal) => { setEdit(m); setTime(hm(m.timeMin)); setChoice(m.option); };
  const save = () => {
    if (!edit || !choice) return;
    const s = useStore.getState(); const day = s.data.blocks[todayISO()]; const timeMin = parseHM(time) ?? edit.timeMin;
    s.put('mealplan', { ...edit, timeMin, option: choice, alternatives: [edit.option, ...edit.alternatives].filter((o) => o.id !== choice.id) });
    // O dia de hoje já está montado: a refeição ainda pendente acompanha a mudança.
    if (day) s.put('blocks', { ...day, blocks: day.blocks.map((b) => b.id === `meal-${edit.id}` && b.status === 'pendente' ? { ...b, start: timeMin, subtitle: `${Math.round(nutrientsOf(choice.items).kcal)} kcal` } : b).sort((x, y) => x.start - y.start) });
    s.showToast(`${edit.title} atualizado.`, () => { const now = useStore.getState(); now.put('mealplan', edit); if (day) now.put('blocks', day); });
    setEdit(null);
  };
  const total = nutrientsOf(plan.flatMap((m) => m.option.items));
  const shopping = new Map<string, { name: string; grams: number }>();
  for (const m of plan) for (const it of m.option.items) {
    const cur = shopping.get(it.food.id) ?? { name: it.food.name, grams: 0 };
    cur.grams += it.grams * 7; shopping.set(it.food.id, cur);
  }
  const items = [...shopping.values()].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <Screen>
      <TopBar scene="comer" title="Plano e lista" onBack={() => goBack('/dieta')} />
      <Card>
        <Muted>Plano diário</Muted>
        <Txt size={20} weight="semibold" num>{fmtInt(total.kcal)} kcal <Muted num>/ meta {fmtInt(goals?.kcal ?? 0)}</Muted></Txt>
        <Muted num size={13}>{Math.round(total.proteinG)}g P · {Math.round(total.carbsG)}g C · {Math.round(total.fatG)}g G</Muted>
      </Card>
      <Gap />
      {plan.map((m) => (
        <Pressable key={m.id} accessibilityRole="button" accessibilityLabel={`Editar ${m.title}`} onPress={() => open(m)} style={{ paddingVertical: 14, borderBottomWidth: 1, borderColor: colors.border }}>
          <Row><Txt weight="semibold" num style={{ width: 56 }}>{hm(m.timeMin)}</Txt><Txt weight="semibold" style={{ flex: 1 }}>{m.title}</Txt><Muted num>{fmtInt(nutrientsOf(m.option.items).kcal)} kcal</Muted><Icon name="chevron-forward" size={16} color={colors.textDim} /></Row>
          <Muted size={13} style={{ marginTop: 6 }}>{m.option.items.map((i) => `${i.food.name} (${i.grams} g)`).join(' · ')}</Muted>
        </Pressable>
      ))}
      <Section title="Lista de compras para 7 dias" />
      <View>
        {items.map((i) => (
          <View key={i.name} style={{ flexDirection: 'row', paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.border }}>
            <Txt style={{ flex: 1 }} numberOfLines={1}>{i.name}</Txt>
            <Txt num color={colors.textMuted}>{i.grams >= 1000 ? `${(i.grams / 1000).toFixed(1).replace('.', ',')} kg` : `${Math.round(i.grams)} g`}</Txt>
          </View>
        ))}
      </View>
      <Sheet visible={!!edit} onClose={() => setEdit(null)}>
        {edit ? <>
          <Txt size={24} weight="semibold">{edit.title}</Txt><Gap />
          <Hora label="Horário" value={time} onChange={setTime} /><Gap />
          <View accessibilityRole="radiogroup">{[edit.option, ...edit.alternatives].slice(0, 5).map((o) => { const on = choice?.id === o.id; return (
            <Pressable key={o.id} accessibilityRole="radio" aria-checked={on} onPress={() => setChoice(o)} style={{ minHeight: 56, justifyContent: 'center', borderBottomWidth: 1, borderColor: colors.border }}>
              <Row style={{ gap: 12 }}><Icon name={on ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={on ? colors.accent : colors.textDim} />
                <View style={{ flex: 1 }}><Txt weight="medium">{o.title}</Txt><Muted size={13} num>{fmtInt(nutrientsOf(o.items).kcal)} kcal · {Math.round(nutrientsOf(o.items).proteinG)} g de proteína</Muted></View></Row>
            </Pressable>); })}</View>
          <Gap /><Button title="Salvar" onPress={save} />
          <Button title="Ver todas as receitas" variant="ghost" style={{ marginTop: 8 }} onPress={() => { setEdit(null); router.push('/dieta/receitas'); }} />
        </> : null}
      </Sheet>
    </Screen>
  );
}
