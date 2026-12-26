import { Energy } from '@/ui/Energy';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { nutrientsOf, swapOptions } from '@/engines';
import type { MealOption } from '@/engines/types';
import type { MealLog, PlannedMeal } from '@/state/models';
import { newId } from '@/state/db';
import { consumedOn } from '@/state/plan';
import { putWithUndo, useList, useStore } from '@/state/store';
import { addDays, fmtInt, hm } from '@/state/time';
import { Bar, Button, Card, Gap, Icon, Muted, Row, Screen, Section, Sheet, TopBar, Txt } from '@/ui/components';
import { setBlockStatus, useNow } from '@/ui/hooks';
import { HubActions } from '@/ui/layout/Hub';
import { colors } from '@/ui/theme';

const sign = (n: number, unit: string) => `${n > 0 ? '+' : n < 0 ? '−' : '±'}${Math.abs(Math.round(n))}${unit}`;

const foods = (m: MealLog) => m.items.map((i) => i.food.id).sort().join();

export default function Dieta() {
  const now = useNow();
  const settings = useStore((s) => s.data.settings.main);
  const plan = useList('mealplan').sort((a, b) => a.timeMin - b.timeMin);
  const meals = useList('meals').filter((m) => m.date === now.date);
  const allMeals = useList('meals');
  const water = useStore((s) => s.data.water[now.date]);
  const put = useStore((s) => s.put);
  const [swap, setSwap] = useState<PlannedMeal | null>(null);
  const [choice, setChoice] = useState<MealOption | null>(null);
  if (!settings) return null;
  const g = settings.goals;
  const eaten = consumedOn(now.date);
  const ml = water?.ml ?? 0;
  const loggedDays = new Set(allMeals.map((m) => m.date).filter((d) => d <= now.date && d > addDays(now.date, -7))).size;
  // Repetir o que já comeu é o registro mais rápido que existe.
  const recent = [...allMeals].filter((m) => m.date !== now.date).sort((a, b) => b.at - a.at)
    .filter((m, i, list) => list.findIndex((x) => foods(x) === foods(m)) === i).slice(0, 3);

  const addWater = (d: number) => putWithUndo('water', { id: now.date, date: now.date, ml: ml + d }, `+${d} ml de água.`);
  const logPlanned = (m: PlannedMeal) => {
    putWithUndo('meals', { id: `${now.date}-${m.id}`, date: now.date, mealId: m.id, title: m.title, items: m.option.items, at: Date.now() }, `${m.title} registrado.`);
    if (useStore.getState().data.blocks[now.date]?.blocks.some((b) => b.id === `meal-${m.id}`)) setBlockStatus(now.date, `meal-${m.id}`, 'feito', `${m.title} registrado.`);
  };
  const openSwap = (m: PlannedMeal) => { setSwap(m); setChoice(null); };
  const options = swap ? swapOptions(swap.option, swap.alternatives, 120, 3) : [];
  const applySwap = () => {
    if (!swap || !choice) return;
    putWithUndo('mealplan', { ...swap, option: choice, alternatives: [swap.option, ...swap.alternatives.filter((a) => a.id !== choice.id)] }, `${swap.title} trocado.`);
    setSwap(null);
  };

  const macro = (label: string, v: number, goal: number) => (
    <View style={{ flex: 1, gap: 6 }}>
      <Muted size={13}>{label}</Muted>
      <Txt weight="semibold" num>{Math.round(v)}<Muted size={13}> / {goal} g</Muted></Txt>
      <Bar value={v / goal} />
    </View>
  );

  return (
    <Screen>
      <TopBar title="Comida" note={`${loggedDays} de 7 dias com registro`} right={<HubActions />} />
      <Button title="Registrar o que comi" icon="add" onPress={() => router.push('/dieta/registrar')} />
      <Gap h={24} />
      <Energy kcal={eaten.kcal} goal={g.kcal} />
      <Row style={{ gap: 16, marginTop: 24 }}>
        {macro('Proteína', eaten.proteinG, g.proteinG)}
        {macro('Carboidrato', eaten.carbsG, g.carbsG)}
        {macro('Gordura', eaten.fatG, g.fatG)}
      </Row>
      <Row style={{ gap: 8, marginTop: 24, paddingVertical: 12, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border }}>
        <View style={{ flex: 1 }}><Txt weight="medium">Água</Txt><Muted size={13} num>{fmtInt(ml)} de {fmtInt(g.waterMl)} ml</Muted></View>
        <Button title="+250 ml" variant="ghost" small onPress={() => addWater(250)} />
        <Button title="+500 ml" variant="ghost" small onPress={() => addWater(500)} />
      </Row>
      {recent.length ? <>
        <Section title="Repetir" />
        {recent.map((m) => (
          <Row key={m.id} style={{ gap: 12, minHeight: 60, borderBottomWidth: 1, borderColor: colors.border }}>
            <View style={{ flex: 1 }}><Txt weight="medium" numberOfLines={1}>{m.items.map((i) => i.food.name.split(',')[0]).join(', ')}</Txt><Muted size={13} num>~{fmtInt(nutrientsOf(m.items).kcal)} kcal · {Math.round(nutrientsOf(m.items).proteinG)} g de proteína</Muted></View>
            <Button title="Repetir" variant="ghost" small onPress={() => putWithUndo('meals', { id: newId(), date: now.date, mealId: null, title: m.title, items: m.items, at: Date.now() }, 'Refeição registrada.')} />
          </Row>
        ))}
      </> : null}
      <Section title="Seu cardápio" right={<Button title="Editar e lista" variant="ghost" small onPress={() => router.push('/dieta/plano')} />} />
      {plan.map((m) => {
        const done = meals.some((x) => x.mealId === m.id);
        const kcal = nutrientsOf(m.option.items).kcal;
        const isNext = !done && m.timeMin <= now.min + 90 && plan.filter((p) => !meals.some((x) => x.mealId === p.id))[0]?.id === m.id;
        return (
          <View key={m.id} style={{ paddingVertical: 14, borderBottomWidth: 1, borderColor: colors.border }}>
            <Row style={{ gap: 14 }}>
              <Muted num style={{ width: 44 }}>{hm(m.timeMin)}</Muted>
              <Pressable style={{ flex: 1 }} onPress={() => router.push({ pathname: '/dieta/registrar', params: { meal: m.id } })} accessibilityRole="button">
                <Txt weight="medium" color={done ? colors.textMuted : colors.text}>{m.title}</Txt>
                <Muted size={13} num>{m.option.title} · {fmtInt(kcal)} kcal</Muted>
              </Pressable>
              {done ? <Icon name="checkmark" color={colors.textMuted} /> : isNext ? null : (
                <Pressable onPress={() => openSwap(m)} accessibilityRole="button" accessibilityLabel={`Trocar ${m.title}`} hitSlop={12}><Icon name="swap-horizontal" color={colors.textMuted} /></Pressable>
              )}
            </Row>
            {isNext ? (
              <Row style={{ gap: 8, marginTop: 12, marginLeft: 58 }}>
                <Button title="Comi isso" small flex onPress={() => logPlanned(m)} />
                <Button title="Trocar" variant="outline" small flex onPress={() => openSwap(m)} />
              </Row>
            ) : null}
          </View>
        );
      })}
      {meals.filter((m) => !m.mealId).map((m) => (
        <Row key={m.id} style={{ gap: 14, paddingVertical: 14, borderBottomWidth: 1, borderColor: colors.border }}>
          <View style={{ flex: 1 }}><Txt weight="medium" color={colors.textMuted}>{m.title}</Txt><Muted size={13} num>{fmtInt(nutrientsOf(m.items).kcal)} kcal</Muted></View>
          <Icon name="checkmark" color={colors.textMuted} />
        </Row>
      ))}
      <Gap h={16} />
      <Button title="Consultar alimentos" variant="outline" small onPress={() => router.push('/dieta/taco')} />
      <Muted size={13} style={{ marginTop: 14 }}>O cardápio é um exemplo para você editar e não substitui nutricionista. Valores da Tabela TACO (Unicamp); as porções são estimativas.</Muted>

      <Sheet visible={!!swap} onClose={() => setSwap(null)}>
        {swap ? (<>
          <Txt size={24} weight="semibold">Trocar {swap.title}</Txt>
          <Muted num style={{ marginTop: 4 }}>Original: {swap.option.title} · {fmtInt(nutrientsOf(swap.option.items).kcal)} kcal · {Math.round(nutrientsOf(swap.option.items).proteinG)}g P</Muted>
          <Gap h={16} />
          {options.length === 0 ? <Muted>Sem alternativas próximas desta refeição.</Muted> : options.map((o) => {
            const on = choice?.id === o.option.id;
            return (
              <Pressable key={o.option.id} onPress={() => setChoice(o.option)} accessibilityRole="radio" aria-selected={on}>
                <Card style={{ marginBottom: 10, borderWidth: 1, borderColor: on ? colors.text : colors.surface }}>
                  <Row style={{ gap: 12 }}>
                    <Icon name={on ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={on ? colors.text : colors.textDim} />
                    <View style={{ flex: 1 }}>
                      <Txt size={16} weight="semibold">{o.option.title}</Txt>
                      <Row style={{ gap: 8, marginTop: 6 }}>
                        <Txt num>{fmtInt(o.totals.kcal)} kcal</Txt>
                        <Muted size={13} num>{sign(o.delta.kcal, ' kcal')} · {sign(o.delta.proteinG, 'g P')} · {sign(o.delta.carbsG, 'g C')}</Muted>
                      </Row>
                    </View>
                  </Row>
                </Card>
              </Pressable>
            );
          })}
          <Row style={{ gap: 12, marginTop: 6 }}>
            <Button title="Cancelar" variant="ghost" onPress={() => setSwap(null)} />
            <Button title="Aplicar troca" flex disabled={!choice} onPress={applySwap} />
          </Row>
        </>) : null}
      </Sheet>
    </Screen>
  );
}
