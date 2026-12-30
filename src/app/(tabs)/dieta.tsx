import { ContextDay } from '@/ui/ContextDay';
import { useMealPlan } from '@/state/useMealPlan';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { bmr, closeDay, fastState, nutrientsOf, safeGoal, swapOptions, weeklyGoal } from '@/engines';
import { weightsByDate } from '@/engines/health';
import type { MealOption } from '@/engines/types';
import type { MealLog, PlannedMeal } from '@/state/models';
import { newId } from '@/state/db';
import { consumedOn } from '@/state/plan';
import { allowed, RECIPES } from '@/state/taco';
import { putWithUndo, useList, useStore } from '@/state/store';
import { addDays, fmtInt, hm } from '@/state/time';
import { Bar, Button, Card, Field, IconButton, Gap, Icon, Muted, Row, Screen, Section, Sheet, Txt } from '@/ui/components';
import { setBlockStatus, useNow } from '@/ui/hooks';
import { Actions, HubBar } from '@/ui/layout/Hub';
import { useCount } from '@/ui/motion';
import { MiniBars } from '@/ui/charts';
import { colors } from '@/ui/theme';

const sign = (n: number, unit: string) => `${n > 0 ? '+' : n < 0 ? '−' : '±'}${Math.abs(Math.round(n))}${unit}`;

const Macro = ({ label, value, goal }: { label: string; value: number; goal: number }) => <Row style={{ gap: 14, minHeight: 32 }}>
  <Txt size={15} weight="semibold" style={{ width: 92 }}>{label}</Txt><View style={{ flex: 1 }}><Bar label={label} value={value / goal} color={colors.text} /></View><Muted size={14} num style={{ minWidth: 96, textAlign: 'right' }}>{Math.round(value)} de {goal} g</Muted>
</Row>;

const foods = (m: MealLog) => m.items.map((i) => i.food.id).sort().join();

export default function Dieta() {
  const now = useNow();
  const settings = useStore((s) => s.data.settings.main);
  const todayBlocks=useStore(s=>s.data.blocks[now.date]?.blocks);
  const plan = useMealPlan().map(m=>({...m,timeMin:todayBlocks?.find(b=>b.id==='meal-'+m.id)?.start ?? m.timeMin})).sort((a, b) => a.timeMin - b.timeMin);
  const meals = useList('meals').filter((m) => m.date === now.date);
  const allMeals = useList('meals');
  const water = useStore((s) => s.data.water[now.date]);
  const waters = useStore((s) => s.data.water);
  const put = useStore((s) => s.put);
  const [swap, setSwap] = useState<PlannedMeal | null>(null);
  const [choice, setChoice] = useState<MealOption | null>(null);
  const kcalNow = useCount(consumedOn(now.date).kcal);
  const mlNow = useCount(water?.ml ?? 0);
  const profile = useStore((s) => s.data.profile.me);
  const weights = weightsByDate(useList('weight')).filter((w) => w.date > addDays(now.date, -28));
  const supplements = useList('supplements').sort((a, b) => a.name.localeCompare(b.name));
  const fast = useList('fasts').filter((f) => !f.endedAt).sort((a, b) => b.startedAt - a.startedAt)[0];
  const [adding, setAdding] = useState(false);
  const [supName, setSupName] = useState(''); const [dose, setDose] = useState('');
  if (!settings) return null;
  const g = settings.goals;
  const eaten = consumedOn(now.date);
  const ml = water?.ml ?? 0;
  const loggedDays = new Set(allMeals.map((m) => m.date).filter((d) => d <= now.date && d > addDays(now.date, -7))).size;
  // Repetir o que já comeu é o registro mais rápido que existe.
  const recent = [...allMeals].filter((m) => m.date !== now.date).sort((a, b) => b.at - a.at)
    .filter((m, i, list) => list.findIndex((x) => foods(x) === foods(m)) === i).slice(0, 3);

  const perDay = new Map<string, number>();
  for (const m of allMeals) if (m.date > addDays(now.date, -28) && m.date < now.date) perDay.set(m.date, (perDay.get(m.date) ?? 0) + nutrientsOf(m.items).kcal);
  const check = profile?.goal && profile.sex && profile.weightKg && profile.heightCm ? weeklyGoal(weights, [...perDay].map(([date, kcal]) => ({ date, kcal })), g.kcal, safeGoal(profile.goal, { weightKg: profile.weightKg, heightCm: profile.heightCm, ageYears: profile.ageYears }), bmr({ sex: profile.sex, weightKg: profile.weightKg, heightCm: profile.heightCm, ageYears: profile.ageYears })) : null;
  const yesterday = allMeals.filter((m) => m.date === addDays(now.date, -1));
  const copyYesterday = () => {
    const s = useStore.getState();
    const fresh = yesterday.filter((m) => !m.mealId || !meals.some((x) => x.mealId === m.mealId)).map((m) => ({ ...m, id: m.mealId ? `${now.date}-${m.mealId}` : newId(), date: now.date, at: Date.now() }));
    for (const m of fresh) s.put('meals', m);
    s.showToast(`${fresh.length} ${fresh.length === 1 ? 'refeição copiada' : 'refeições copiadas'} de ontem.`, () => { for (const m of fresh) useStore.getState().remove('meals', m.id); });
  };
  const addSupplement = (name: string, amount: string) => { putWithUndo('supplements', { id: newId(), name, dose: amount, done: [] }, `${name} adicionado.`); setAdding(false); setSupName(''); setDose(''); };
  const addWater = (d: number) => putWithUndo('water', { id: now.date, date: now.date, ml: Math.max(0, ml + d) }, `${d > 0 ? '+' : '−'}${Math.abs(d)} ml de água.`);
  const logPlanned = (m: PlannedMeal) => {
    putWithUndo('meals', { id: `${now.date}-${m.id}`, date: now.date, mealId: m.id, title: m.title, items: m.option.items, at: Date.now() }, `${m.title} registrado.`);
    if (useStore.getState().data.blocks[now.date]?.blocks.some((b) => b.id === `meal-${m.id}`)) setBlockStatus(now.date, `meal-${m.id}`, 'feito', `${m.title} registrado.`);
  };
  const openSwap = (m: PlannedMeal) => { setSwap(m); setChoice(null); };
  const options = swap ? swapOptions(swap.option, swap.alternatives, 120, 3) : [];
  const applySwap = () => {
    if (!swap || !choice) return;
    putWithUndo('mealplan', { ...swap, timeMin:useStore.getState().data.mealplan[swap.id]?.timeMin ?? swap.timeMin, option: choice, alternatives: [swap.option, ...swap.alternatives.filter((a) => a.id !== choice.id)] }, `${swap.title} trocado.`);
    setSwap(null);
  };

  const ideas = !meals.length || !g.kcal ? [] : closeDay(RECIPES.filter((x) => allowed(x, profile?.avoid)), { kcal: g.kcal - eaten.kcal, proteinG: g.proteinG - eaten.proteinG });

  const week = Array.from({ length: 7 }, (_, i) => addDays(now.date, i - 6));
  const goals = g.kcal > 0 && g.proteinG > 0 && g.carbsG > 0 && g.fatG > 0;

  return (
    <Screen>
      <HubBar title="Comida" note={`${loggedDays} de 7 dias com registro`} />
      <Row style={{ gap: 12, alignItems: 'flex-end' }}><Txt size={64} weight="bold" num>{fmtInt(kcalNow)}</Txt><Muted num style={{ flex: 1, paddingBottom: 9 }}>{goals ? `de ${fmtInt(g.kcal)}\n` : ''}calorias</Muted></Row>
      {goals ? <View style={{ marginTop: 10 }}><Macro label="Proteína" value={eaten.proteinG} goal={g.proteinG} /><Macro label="Carboidrato" value={eaten.carbsG} goal={g.carbsG} /><Macro label="Gordura" value={eaten.fatG} goal={g.fatG} /></View>
        : <Muted>Sem metas definidas. Você pode registrar alimentos normalmente.</Muted>}
      {goals && meals.length ? <Muted size={14} num style={{ marginTop: 6 }}>{eaten.kcal <= g.kcal ? `Ainda cabem ${fmtInt(g.kcal - eaten.kcal)} kcal` : `${fmtInt(eaten.kcal - g.kcal)} kcal além da referência`}</Muted> : null}
      <Button title="Registrar refeição" icon="add" style={{ marginTop: 16, marginBottom: 16 }} onPress={() => router.push('/dieta/registrar')} />
      <ContextDay area="dieta" />
      <Section title="Seu cardápio" right={<Button title="Editar e lista" variant="ghost" small onPress={() => router.push('/dieta/plano')} />} />
      {plan.length < 4 && !!profile?.avoid?.length && <Muted>Não encontramos sugestões para todos os horários com seus filtros. Você pode registrar uma refeição manualmente.</Muted>}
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
                <Pressable onPress={() => openSwap(m)} accessibilityRole="button" accessibilityLabel={`Trocar ${m.title}`} style={{ width: 44, height: 44, marginRight: -12, alignItems: 'center', justifyContent: 'center' }}><Icon name="swap-horizontal" color={colors.textMuted} /></Pressable>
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
          <Pressable accessibilityRole="button" accessibilityLabel={`Editar ${m.title}`} style={{ flex: 1, minHeight: 44, justifyContent: 'center' }} onPress={() => router.push({ pathname: '/dieta/registrar', params: { log: m.id } })}><Txt weight="medium" color={colors.textMuted}>{m.title}</Txt><Muted size={13} num>{fmtInt(nutrientsOf(m.items).kcal)} kcal</Muted></Pressable>
          <Icon name="checkmark" color={colors.textMuted} />
        </Row>
      ))}
      <Row style={{ gap: 10, marginTop: 18, alignItems: 'stretch' }}>
        <Card style={{ flex: 1, padding: 14, gap: 10 }}>
          <Row style={{ gap: 7, minHeight: 28 }}><Icon name="water-outline" size={18} /><Txt size={14} weight="semibold" style={{ flex: 1 }}>Água</Txt>{ml > 0 ? <View style={{ margin: -8 }}><IconButton name="remove" size={18} label="Tirar 250 ml" onPress={() => addWater(-250)} /></View> : null}</Row>
          <Txt size={26} weight="bold" num>{fmtInt(mlNow)}<Muted size={13}>{g.waterMl ? ` de ${fmtInt(g.waterMl)}` : ''} ml</Muted></Txt>
          {g.waterMl > 0 ? <MiniBars days={week} values={week.map((d) => (waters[d]?.ml ?? 0) / g.waterMl)} today={now.date} height={28} /> : null}
          <Row style={{ gap: 6 }}><Button title="+250" variant="ghost" small flex onPress={() => addWater(250)} /><Button title="+500" variant="ghost" small flex onPress={() => addWater(500)} /></Row>
        </Card>
        <Card style={{ flex: 1, padding: 14, gap: 10 }} onPress={() => router.push('/dieta/jejum')}>
          <Row style={{ gap: 7, minHeight: 28 }}><Icon name="timer-outline" size={18} /><Txt size={14} weight="semibold">Jejum</Txt></Row>
          <Txt size={26} weight="bold" num>{fast ? `${Math.floor(fastState(fast, now.ms).hours)} h` : '–'}</Txt>
          <Muted size={13}>{fast ? `Meta de ${fast.goalH} horas` : 'Marque o começo e o fim da sua janela'}</Muted>
        </Card>
      </Row>
      <Gap />
      <Actions items={[['Receitas', 'restaurant', '/dieta/receitas'], ['Código', 'barcode', '/dieta/codigo'], ['Alimentos', 'search', '/dieta/taco']]} />
      {ideas.length ? <><Section title="Ideias para a próxima refeição" />
        {ideas.map((o) => { const n = nutrientsOf(o.items); return <Row key={o.id} style={{ gap: 12, minHeight: 60, borderBottomWidth: 1, borderColor: colors.border }}>
          <View style={{ flex: 1 }}><Txt weight="medium">{o.title}</Txt><Muted size={13} num>{fmtInt(n.kcal)} kcal · {Math.round(n.proteinG)} g de proteína</Muted></View>
          <Button title="Comi isso" variant="ghost" small onPress={() => putWithUndo('meals', { id: newId(), date: now.date, mealId: null, title: o.title, items: o.items, at: Date.now() }, 'Refeição registrada.')} />
        </Row>; })}</> : null}
      <Gap />
      {check && Math.abs(check.kcal - g.kcal) >= 50 ? <Card style={{ marginTop: 12 }}>
        <Row style={{ gap: 14 }}><View style={{ flex: 1 }}><Txt size={18} weight="bold">Hora de rever sua meta</Txt>
          <Muted size={14} num style={{ marginTop: 4 }}>Pelos {check.days} dias anotados, seu corpo gasta perto de {fmtInt(check.spentKcal)} kcal. O peso mudou {check.kgPerWeek > 0 ? '+' : check.kgPerWeek < 0 ? '−' : ''}{Math.abs(check.kgPerWeek).toLocaleString('pt-BR')} kg por semana.</Muted></View></Row>
        <Button title={`Mudar de ${fmtInt(g.kcal)} para ${fmtInt(check.kcal)} kcal`} small style={{ marginTop: 14 }} onPress={() => putWithUndo('settings', { ...settings, goals: { ...g, kcal: check.kcal, carbsG: Math.max(0, Math.round((check.kcal - g.proteinG * 4 - g.fatG * 9) / 4)) } }, 'Meta atualizada.')} />
      </Card> : null}
      <Section title="Suplementos" right={<Button title="Adicionar" icon="add" variant="ghost" small onPress={() => setAdding(true)} />} />
      {!supplements.length ? <Muted>Creatina, vitamina D ou o que você já usa. Marque todo dia com um toque.</Muted> : supplements.map((x) => {
        const on = x.done.includes(now.date);
        return <Row key={x.id} style={{ minHeight: 60, borderBottomWidth: 1, borderColor: colors.border }}>
          <Pressable accessibilityRole="checkbox" aria-checked={on} accessibilityLabel={x.name} style={{ flex: 1 }} onPress={() => putWithUndo('supplements', { ...x, done: on ? x.done.filter((d) => d !== now.date) : [...x.done, now.date] }, on ? `${x.name} desmarcado.` : `${x.name} tomado.`)}>
            <Row style={{ gap: 14 }}><Icon name={on ? 'checkmark-circle' : 'ellipse-outline'} size={28} color={on ? colors.accent : colors.textDim} /><View style={{ flex: 1 }}><Txt weight="medium">{x.name}</Txt>{x.dose ? <Muted size={13}>{x.dose}</Muted> : null}</View></Row></Pressable>
          <IconButton name="trash-outline" color={colors.textMuted} label={`Remover ${x.name}`} onPress={() => { const s = useStore.getState(); s.remove('supplements', x.id); s.showToast(`${x.name} removido.`, () => useStore.getState().put('supplements', x)); }} />
        </Row>;
      })}
      {yesterday.length && !meals.length ? <Button title="Copiar tudo de ontem" icon="copy-outline" variant="outline" style={{ marginTop: 16 }} onPress={copyYesterday} /> : null}
      {recent.length ? <>
        <Section title="Repetir" />
        {recent.map((m) => (
          <Row key={m.id} style={{ gap: 12, minHeight: 60, borderBottomWidth: 1, borderColor: colors.border }}>
            <View style={{ flex: 1 }}><Txt weight="medium" numberOfLines={1}>{m.items.map((i) => i.food.name.split(',')[0]).join(', ')}</Txt><Muted size={13} num>~{fmtInt(nutrientsOf(m.items).kcal)} kcal · {Math.round(nutrientsOf(m.items).proteinG)} g de proteína</Muted></View>
            <Button title="Repetir" variant="ghost" small onPress={() => putWithUndo('meals', { id: newId(), date: now.date, mealId: null, title: m.title, items: m.items, at: Date.now() }, 'Refeição registrada.')} />
          </Row>
        ))}
      </> : null}
      <Muted size={13} style={{ marginTop: 14 }}>O cardápio é um exemplo para você editar e não substitui nutricionista. Valores da Tabela TACO (Unicamp); as porções são estimativas. Grávidas, quem amamenta e quem tem doença nos rins, diabetes ou transtorno alimentar devem seguir a meta do seu profissional.</Muted>

      <Sheet visible={adding} onClose={() => setAdding(false)}>
        <Txt size={24} weight="bold">Adicionar suplemento</Txt><Gap />
        <Row style={{ gap: 8, flexWrap: 'wrap' }}>{['Creatina', 'Whey', 'Vitamina D', 'Ômega 3', 'Cafeína', 'Multivitamínico'].filter((n) => !supplements.some((x) => x.name === n)).map((n) => <Button key={n} title={n} variant={supName === n ? 'light' : 'ghost'} small onPress={() => setSupName(n)} />)}</Row><Gap />
        <Field label="Nome" placeholder="Nome" value={supName} onChangeText={setSupName} /><Gap h={8} />
        <Field label="Quantidade" placeholder="Quantidade do rótulo ou da sua orientação" value={dose} onChangeText={setDose} /><Gap />
        <Button title="Adicionar" disabled={!supName.trim()} onPress={() => addSupplement(supName.trim(), dose.trim())} />
        <Muted size={13} style={{ marginTop: 12 }}>O PYRE só lembra e marca. A dose é com você e seu profissional de saúde.</Muted>
      </Sheet>
      <Sheet visible={!!swap} onClose={() => setSwap(null)}>
        {swap ? (<>
          <Txt size={24} weight="semibold">Trocar {swap.title}</Txt>
          <Muted num style={{ marginTop: 4 }}>Original: {swap.option.title} · {fmtInt(nutrientsOf(swap.option.items).kcal)} kcal · {Math.round(nutrientsOf(swap.option.items).proteinG)}g P</Muted>
          <Gap h={16} />
          {options.length === 0 ? <Muted>Sem alternativas próximas desta refeição.</Muted> : options.map((o) => {
            const on = choice?.id === o.option.id;
            return (
              <Pressable key={o.option.id} onPress={() => setChoice(o.option)} accessibilityRole="radio" aria-checked={on}>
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
