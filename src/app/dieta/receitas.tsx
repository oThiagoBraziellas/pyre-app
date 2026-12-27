import { useMealPlan } from '@/state/useMealPlan';
import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { nutrientsOf } from '@/engines';
import { newId } from '@/state/db';
import { putWithUndo, useList, useStore } from '@/state/store';
import { allowed, RECIPES, type Recipe, type Slot } from '@/state/taco';
import { fmtInt, todayISO } from '@/state/time';
import { Button, Card, Chip, Gap, Muted, Row, Screen, Section, Sheet, TopBar, Txt } from '@/ui/components';
import { PyreEmpty } from '@/ui/mascot';
import { goBack } from '@/ui/nav';
import { Ring } from '@/ui/Ring';
import { colors } from '@/ui/theme';

const SLOTS: [Slot, string][] = [['cafe', 'Café da manhã'], ['almoco', 'Almoço'], ['lanche', 'Lanche'], ['jantar', 'Jantar']];

export default function Receitas() {
  const { pick, meal } = useLocalSearchParams<{ pick?: string; meal?: string }>();
  const [slot, setSlot] = useState<Slot | 'proteina' | 'rapida' | null>(null);
  const [open, setOpen] = useState<Recipe | null>(null);
  const avoid = useStore((s) => s.data.profile.me?.avoid) ?? [];
  const plan = useMealPlan();
  const list = RECIPES.filter((r) => allowed(r, avoid) && (!slot || r.slot === slot || (slot === 'proteina' && nutrientsOf(r.items).proteinG >= 35) || (slot === 'rapida' && r.minutes <= 10)));
  const n = open && nutrientsOf(open.items);
  const target = open && plan.find((m) => m.id === open.slot);
  return (
    <Screen>
      <TopBar scene="cozinhar" title="Receitas" note={avoid.length ? `Filtros · ${avoid.join(', ').toLowerCase()}` : 'Ingredientes da tabela TACO'} onBack={() => goBack('/dieta')} />
      <Row style={{ gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>{[...SLOTS, ['proteina', 'Muita proteína'], ['rapida', 'Até 10 minutos']].map(([k, l]) => <Chip key={k} label={l} active={slot === k} onPress={() => setSlot(slot === k ? null : k as typeof slot)} />)}</Row>
      {!list.length ? <PyreEmpty move="procurar">Nenhuma receita com esse filtro.</PyreEmpty> : null}
      {list.map((r) => { const t = nutrientsOf(r.items); return (
        <Card key={r.id} style={{ marginBottom: 10, paddingVertical: 14 }} onPress={() => setOpen(r)}><Row style={{ gap: 16 }}>
          <Ring size={74} stroke={7} value={(t.proteinG * 4) / t.kcal}><Txt size={18} weight="bold" num>{Math.round(t.proteinG)}</Txt><Muted size={11}>g prot.</Muted></Ring>
          <View style={{ flex: 1 }}><Txt size={17} weight="bold">{r.title}</Txt><Muted size={14} num style={{ marginTop: 3 }}>{fmtInt(t.kcal)} kcal · {r.minutes} min</Muted></View>
        </Row></Card>); })}
      <Sheet visible={!!open} onClose={() => setOpen(null)}>
        {open && n ? <>
          <Txt size={26} weight="bold">{open.title}</Txt>
          <Muted num style={{ marginTop: 4 }}>{fmtInt(n.kcal)} kcal · {Math.round(n.proteinG)} g de proteína · {Math.round(n.carbsG)} g de carboidrato · {Math.round(n.fatG)} g de gordura</Muted>
          <ScrollView style={{ flexShrink: 1, marginVertical: 10 }}>
            <Section title="Ingredientes" />
            {open.items.map((i) => <Row key={i.food.id} style={{ minHeight: 40 }}><Txt style={{ flex: 1 }}>{i.food.name}</Txt><Muted num>{i.grams} g</Muted></Row>)}
            <Section title="Preparo" />
            {open.steps.map((s, i) => <Row key={s} style={{ gap: 12, alignItems: 'flex-start', paddingVertical: 7 }}><Txt weight="bold" num color={colors.accent}>{i + 1}</Txt><Txt style={{ flex: 1 }}>{s}</Txt></Row>)}
          </ScrollView>
          {pick ? <Button title="Adicionar à refeição" onPress={() => { setOpen(null); router.dismissTo({ pathname: '/dieta/registrar', params: { meal: meal ?? '', add: `${open.items.map((i) => `${i.food.id}:${i.grams}`).join(',')}@${Date.now()}` } }); }} />
          : <Button title="Comi isso" onPress={() => { putWithUndo('meals', { id: newId(), date: todayISO(), mealId: null, title: open.title, items: open.items, at: Date.now() }, 'Refeição registrada.'); setOpen(null); router.navigate('/dieta'); }} />}
          {target && !pick ? <><Gap h={8} /><Button title={`Pôr no cardápio · ${target.title}`} variant="ghost" onPress={() => { const { id, title, items } = open; putWithUndo('mealplan', { ...target, option: { id, title, items }, alternatives: [target.option, ...target.alternatives.filter((a) => a.id !== id)] }, 'Cardápio atualizado.'); setOpen(null); }} /></> : null}
        </> : null}
      </Sheet>
    </Screen>
  );
}
