import React, { useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { goBack } from '@/ui/nav';
import { normalize, nutrientsOf } from '@/engines';
import type { Food } from '@/engines/types';
import { putWithUndo, useList, useStore } from '@/state/store';
import { TACO } from '@/state/taco';
import { fmt1, fmtInt, todayISO } from '@/state/time';
import { Button, Chip, Field, Gap, Icon, IconButton, ListItem, LogoP, Row, Screen, Sheet, Txt } from '@/ui/components';
import { colors } from '@/ui/theme';

type Filter = 'todos' | 'recentes' | 'favoritos' | 'compras';
const GRAMS = [50, 100, 150, 200];

export default function Taco() {
  const { pick, meal } = useLocalSearchParams<{ pick?: string; meal?: string }>();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('todos');
  const [sel, setSel] = useState<Food | null>(null);
  const [grams, setGrams] = useState(100);
  const meals = useList('meals');
  const favs = useStore((s) => s.data.favorites);
  const plan = useList('mealplan');
  const put = useStore((s) => s.put);
  const remove = useStore((s) => s.remove);

  const list = useMemo(() => {
    let base: Food[] = TACO;
    if (filter === 'recentes') {
      const ids = meals.sort((a, b) => b.at - a.at).flatMap((m) => m.items.map((i) => i.food.id));
      base = Array.from(new Set(ids)).map((id) => TACO.find((f) => f.id === id)).filter((f): f is Food => !!f);
    } else if (filter === 'favoritos') base = TACO.filter((f) => favs[f.id]);
    else if (filter === 'compras') {
      const ids = new Set(plan.flatMap((m) => m.option.items.map((i) => i.food.id)));
      base = TACO.filter((f) => ids.has(f.id));
    }
    const words = normalize(q).split(/\s+/).filter(Boolean);
    if (!words.length) return base;
    const hits = base.filter((f) => { const n = normalize(f.name); return words.every((w) => n.includes(w)); });
    // nomes que começam pela palavra buscada primeiro, depois os mais curtos
    return hits.sort((a, b) => Number(!normalize(a.name).startsWith(words[0])) - Number(!normalize(b.name).startsWith(words[0])) || a.name.length - b.name.length);
  }, [q, filter, meals, favs, plan]);

  const n = sel ? nutrientsOf([{ food: sel, grams }]) : null;
  const target = meal ? plan.find((m) => m.id === meal) : undefined;
  const add = () => {
    if (!sel) return;
    if (pick) { router.navigate({ pathname: '/dieta/registrar', params: { meal: meal ?? '', add: `${sel.id}:${grams}:${Date.now()}` } }); return; }
    const date = todayISO();
    putWithUndo('meals', { id: `${date}-${Date.now().toString(36)}`, date, mealId: null, title: sel.name, items: [{ food: sel, grams }], at: Date.now() }, `${sel.name} adicionado.`);
    setSel(null);
  };

  return (
    <Screen scroll={false}>
      <Row style={{ paddingVertical: 12, gap: 10 }}>
        <IconButton name="arrow-back" label="Voltar" onPress={() => goBack('/dieta')} />
        <Txt size={24} weight="bold">Tabela TACO</Txt>
        <View style={{ backgroundColor: colors.surface3, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.ok }} /><Txt size={13} color={colors.ok}>Offline</Txt>
        </View>
        <View style={{ flex: 1 }} /><LogoP size={24} />
      </Row>
      <Field value={q} onChangeText={setQ} placeholder="Buscar alimento na TACO..." />
      <Row style={{ gap: 8, marginVertical: 12 }}>
        {(['todos', 'recentes', 'favoritos', 'compras'] as Filter[]).map((f) => <Chip key={f} label={f[0].toUpperCase() + f.slice(1)} active={filter === f} onPress={() => setFilter(f)} />)}
      </Row>
      <FlatList data={list} keyExtractor={(f) => f.id} initialNumToRender={20} ItemSeparatorComponent={() => <Gap h={8} />}
        renderItem={({ item }) => (
          <ListItem title={item.name} subtitle={`${fmtInt(item.kcal)} kcal · ${Math.round(item.proteinG)}g P · ${Math.round(item.carbsG)}g C`} onPress={() => { setSel(item); setGrams(100); }}
            right={favs[item.id] ? <Icon name="star" size={16} color={colors.accent} /> : undefined} />
        )}
        ListEmptyComponent={<Txt color={colors.textMuted} center>Nada encontrado.</Txt>} />
      <Sheet visible={!!sel} onClose={() => setSel(null)}>
        {sel && n ? (<>
          <Row><Txt size={20} weight="bold" style={{ flex: 1 }}>{sel.name}</Txt>
            <IconButton name={favs[sel.id] ? 'star' : 'star-outline'} label="Favoritar" color={colors.accent} onPress={() => (favs[sel.id] ? remove('favorites', sel.id) : put('favorites', { id: sel.id }))} />
          </Row>
          <Row style={{ gap: 8, marginTop: 14 }}>
            {GRAMS.map((g) => <View key={g} style={{ flex: 1 }}><Chip label={`${g}g`} tone={grams === g ? 'accent' : undefined} onPress={() => setGrams(g)} /></View>)}
          </Row>
          <Txt center num style={{ marginVertical: 16 }}>{fmtInt(n.kcal)} kcal  ·  {Math.round(n.proteinG)}g P  ·  {Math.round(n.carbsG)}g C  ·  {fmt1(n.fatG)}g G</Txt>
          <Button title={pick ? 'Adicionar à refeição' : target ? `Adicionar ao ${target.title}` : 'Registrar agora'} onPress={add} />
        </>) : null}
      </Sheet>
    </Screen>
  );
}
