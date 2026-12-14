import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { nutrientsOf, swapOptions } from '@/engines';
import type { MealOption } from '@/engines/types';
import type { PlannedMeal } from '@/state/models';
import { consumedOn } from '@/state/plan';
import { putWithUndo, useList, useStore } from '@/state/store';
import { fmtInt, hm } from '@/state/time';
import { Button, Card, Gap, Icon, LogoP, Muted, Row, Screen, Segments, Sheet, Txt } from '@/ui/components';
import { setBlockStatus, useNow } from '@/ui/hooks';
import { colors } from '@/ui/theme';

const sign = (n: number, unit: string) => `${n > 0 ? '+' : n < 0 ? '−' : '±'}${Math.abs(Math.round(n))}${unit}`;

export default function Dieta() {
  const now = useNow();
  const settings = useStore((s) => s.data.settings.main);
  const plan = useList('mealplan').sort((a, b) => a.timeMin - b.timeMin);
  const meals = useList('meals').filter((m) => m.date === now.date);
  const water = useStore((s) => s.data.water[now.date]);
  const put = useStore((s) => s.put);
  const [swap, setSwap] = useState<PlannedMeal | null>(null);
  const [choice, setChoice] = useState<MealOption | null>(null);
  if (!settings) return null;
  const g = settings.goals;
  const eaten = consumedOn(now.date);
  const ml = water?.ml ?? 0;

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

  const macro = (label: string, v: number, goal: number, color: string) => (
    <View style={{ marginTop: 14 }}>
      <Row><Txt style={{ flex: 1 }}>{label}</Txt><Txt num>{Math.round(v)}g <Muted>/ {goal}g</Muted></Txt></Row>
      <Gap h={8} /><Segments value={v / goal} color={color} />
    </View>
  );

  return (
    <Screen>
      <View style={{ alignItems: 'center', marginTop: 14 }}><LogoP size={28} /></View>
      <Row style={{ marginTop: 18 }}>
        <Txt size={30} weight="bold" style={{ flex: 1 }}>Dieta</Txt>
        <Button title="Plano & Lista" icon="calendar-outline" variant="outline" small onPress={() => router.push('/dieta/plano')} />
      </Row>
      <Gap h={16} />
      <Card>
        <Row><Txt size={22} weight="bold" num style={{ flex: 1 }}>{fmtInt(eaten.kcal)} / {fmtInt(g.kcal)} kcal</Txt><Muted num>{eaten.kcal <= g.kcal ? `Restam ${fmtInt(g.kcal - eaten.kcal)} kcal` : `${fmtInt(eaten.kcal - g.kcal)} kcal acima`}</Muted></Row>
        {macro('Proteína', eaten.proteinG, g.proteinG, colors.accent)}
        {macro('Carboidrato', eaten.carbsG, g.carbsG, colors.carb)}
        {macro('Gordura', eaten.fatG, g.fatG, colors.ok)}
      </Card>
      <Gap h={12} />
      <Card style={{ paddingVertical: 12 }}>
        <Row style={{ gap: 8 }}>
          <Icon name="water-outline" color={colors.textMuted} />
          <Muted num style={{ flex: 1 }}>Água: <Txt num>{fmtInt(ml)}</Txt> / {fmtInt(g.waterMl)} ml</Muted>
          <Button title="+250" variant="ghost" small onPress={() => addWater(250)} />
          <Button title="+500" variant="ghost" small onPress={() => addWater(500)} />
        </Row>
      </Card>
      <Gap h={16} />
      {plan.map((m) => {
        const done = meals.some((x) => x.mealId === m.id);
        const kcal = nutrientsOf(m.option.items).kcal;
        const isNext = !done && m.timeMin <= now.min + 90 && plan.filter((p) => !meals.some((x) => x.mealId === p.id))[0]?.id === m.id;
        return (
          <Card key={m.id} style={{ marginBottom: 10, paddingVertical: 14 }}>
            <Row style={{ gap: 10 }}>
              <Txt weight="bold" num>{hm(m.timeMin)}</Txt>
              <Pressable style={{ flex: 1 }} onPress={() => router.push({ pathname: '/dieta/registrar', params: { meal: m.id } })} accessibilityRole="button">
                <Txt numberOfLines={1}>{m.title} <Muted num>· {fmtInt(kcal)} kcal</Muted></Txt>
                <Muted size={12} numberOfLines={1}>{m.option.title}</Muted>
              </Pressable>
              {done ? <Icon name="checkmark-circle" size={24} color={colors.ok} /> : isNext ? (
                <Row style={{ gap: 6 }}>
                  <Button title="Registrar" small onPress={() => logPlanned(m)} />
                  <Button title="Trocar" variant="outline" small onPress={() => openSwap(m)} />
                </Row>
              ) : (
                <Pressable onPress={() => openSwap(m)} accessibilityLabel={`Trocar ${m.title}`} hitSlop={8}><Icon name="swap-horizontal" color={colors.textMuted} /></Pressable>
              )}
            </Row>
          </Card>
        );
      })}
      {meals.filter((m) => !m.mealId).map((m) => (
        <Card key={m.id} style={{ marginBottom: 10, paddingVertical: 14 }}>
          <Row><Txt style={{ flex: 1 }}>{m.title} <Muted num>· {fmtInt(nutrientsOf(m.items).kcal)} kcal</Muted></Txt><Icon name="checkmark-circle" size={24} color={colors.ok} /></Row>
        </Card>
      ))}
      <Row style={{ gap: 10, marginTop: 6 }}>
        <Button title="Registrar refeição" icon="camera-outline" flex onPress={() => router.push('/dieta/registrar')} />
        <Button title="TACO" icon="search" variant="outline" onPress={() => router.push('/dieta/taco')} />
      </Row>

      <Sheet visible={!!swap} onClose={() => setSwap(null)}>
        {swap ? (<>
          <Txt size={24} weight="bold">Trocar {swap.title}</Txt>
          <Muted num style={{ marginTop: 4 }}>Original: {swap.option.title} · {fmtInt(nutrientsOf(swap.option.items).kcal)} kcal · {Math.round(nutrientsOf(swap.option.items).proteinG)}g P</Muted>
          <Gap h={16} />
          {options.length === 0 ? <Muted>Sem alternativas próximas desta refeição.</Muted> : options.map((o) => {
            const on = choice?.id === o.option.id;
            return (
              <Pressable key={o.option.id} onPress={() => setChoice(o.option)} accessibilityRole="radio" accessibilityState={{ selected: on }}>
                <Card style={{ marginBottom: 10, borderColor: on ? colors.accent : colors.border }}>
                  <Row style={{ gap: 12 }}>
                    <Icon name={on ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={on ? colors.accent : colors.textDim} />
                    <View style={{ flex: 1 }}>
                      <Txt size={16} weight="semibold">{o.option.title}</Txt>
                      <Row style={{ gap: 8, marginTop: 6 }}>
                        <Txt num>{fmtInt(o.totals.kcal)} kcal</Txt>
                        <View style={{ backgroundColor: on ? colors.accentSoft : colors.surface3, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }}>
                          <Txt size={12} num color={on ? '#FF8A80' : colors.textMuted}>{sign(o.delta.kcal, ' kcal')} · {sign(o.delta.proteinG, 'g P')} · {sign(o.delta.carbsG, 'g C')}</Txt>
                        </View>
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
