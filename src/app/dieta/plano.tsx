import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { goBack } from '@/ui/nav';
import { nutrientsOf } from '@/engines';
import { useList, useStore } from '@/state/store';
import { fmtInt, hm } from '@/state/time';
import { Card, Gap, Section, Muted, Row, Screen, TopBar, Txt } from '@/ui/components';
import { colors } from '@/ui/theme';

// Plano semanal (o mesmo cardápio diário, ajustável por troca) e lista de compras derivada para 7 dias.
export default function Plano() {
  const plan = useList('mealplan').sort((a, b) => a.timeMin - b.timeMin);
  const goals = useStore((s) => s.data.settings.main?.goals);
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
        <View key={m.id} style={{ paddingVertical: 14, borderBottomWidth: 1, borderColor: colors.border }}>
          <Row><Txt weight="semibold" num style={{ width: 56 }}>{hm(m.timeMin)}</Txt><Txt weight="semibold" style={{ flex: 1 }}>{m.title}</Txt><Muted num>{fmtInt(nutrientsOf(m.option.items).kcal)} kcal</Muted></Row>
          <Muted size={13} style={{ marginTop: 6 }}>{m.option.items.map((i) => `${i.food.name} (${i.grams} g)`).join(' · ')}</Muted>
        </View>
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
    </Screen>
  );
}
