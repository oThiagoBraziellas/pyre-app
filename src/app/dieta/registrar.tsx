import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { goBack } from '@/ui/nav';
import { aiQuota, nutrientsOf, parseMeal } from '@/engines';
import type { FoodPortion } from '@/engines/types';
import { apiConfigured, fn } from '@/integration/api';
import { newId } from '@/state/db';
import { putWithUndo, useList, useStore } from '@/state/store';
import { useMealPlan } from '@/state/useMealPlan';
import { foodById, matchFood, TACO } from '@/state/taco';
import { fmtInt, todayISO } from '@/state/time';
import { Button, Card, Field, Gap, Icon, Muted, Row, Screen, Section, Sheet, TopBar, Txt, IconButton } from '@/ui/components';
import { setBlockStatus } from '@/ui/hooks';
import { colors, radius } from '@/ui/theme';

type Mode = 'foto' | 'galeria' | 'texto';

export default function Registrar() {
  const { meal, add, product, log, at } = useLocalSearchParams<{ meal?: string; add?: string; product?: string; log?: string; at?: string }>();
  const planned = useMealPlan().find(m => m.id === meal);
  // Reabrir uma refeição já registrada mostra o que foi comido, não o cardápio.
  const [logged] = useState(() => { const all = useStore.getState().data.meals; return log ? all[log] : meal ? all[`${todayISO()}-${meal}`] : undefined; });
  const usage = useStore((s) => s.data.settings.main?.aiDailyLimit ?? 5);
  const [mode, setMode] = useState<Mode>('texto');
  const [text, setText] = useState('');
  const [items, setItems] = useState<FoodPortion[]>(logged?.items ?? planned?.option.items ?? []);
  const [unmatched, setUnmatched] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [used, setUsed] = useState(0);
  // O texto soma ao que a pessoa pôs; só o cardápio sugerido, ainda sem mexer, é trocado por ele.
  const [suggested, setSuggested] = useState(!logged && !!planned);
  const parsed = useMemo(() => (text.trim() ? parseMeal(text, TACO) : null), [text]);
  const reviewList = parsed ? [...(suggested ? [] : items), ...parsed.items] : items;
  const join = (more: FoodPortion[]) => {
    if (parsed) { setUnmatched(parsed.unmatched); setText(''); }
    setItems([...reviewList, ...more]); setSuggested(false);
  };

  // Alimento da tabela ou receita: `id:gramas,id:gramas@hora`. O que já estava na refeição, até o texto ainda não confirmado, continua.
  useEffect(() => {
    if (!add) return;
    join(add.split('@')[0].split(',').flatMap((x) => { const [id, g] = x.split(':'); const food = foodById(id); return food ? [{ food, grams: Number(g) || 100 }] : []; }));
  }, [add]); // eslint-disable-line react-hooks/exhaustive-deps

  // Produto do código de barras chega inteiro: não está na TACO.
  useEffect(() => {
    if (!product) return;
    try { const p = JSON.parse(product) as FoodPortion; if (p.food?.name && p.food.kcal >= 0) join([p]); } catch { /* link quebrado: a pessoa escreve */ }
  }, [product, at]); // eslint-disable-line react-hooks/exhaustive-deps
  const saved = useList('saved_meals').sort((a, b) => a.title.localeCompare(b.title));
  const [quick, setQuick] = useState('');
  const [name, setName] = useState<string | null>(null);

  const totals = nutrientsOf(reviewList);
  const quota = aiQuota(used, usage);

  const editGrams = (i: number, d: number) => {
    join([]);
    setItems((cur) => cur.map((x, k) => (k === i ? { ...x, grams: Math.max(5, x.grams + d) } : x)));
  };
  const removeItem = (i: number) => { join([]); setItems((cur) => cur.filter((_, k) => k !== i)); };

  const pickImage = async (source: 'foto' | 'galeria') => {
    setMsg(null);
    if (!quota.allowed) { setMsg('Limite diário de leituras atingido.'); return; }
    const session = useStore.getState().auth;
    if (!apiConfigured() || !session) { setMsg('A leitura por foto precisa de conta e internet. Escreva o que comeu.'); return; }
    const picker = await import('expo-image-picker');
    if (source === 'foto') {
      const perm = await picker.requestCameraPermissionsAsync();
      if (!perm.granted) { setMsg('Sem permissão para a câmera. Libere nas configurações do aparelho ou use a galeria.'); return; }
    }
    const res = source === 'foto'
      ? await picker.launchCameraAsync({ quality: 1, mediaTypes: ['images'] })
      : await picker.launchImageLibraryAsync({ quality: 1, mediaTypes: ['images'] });
    if (res.canceled || !res.assets[0]) return;
    setBusy(true);
    try {
      const { manipulateAsync, SaveFormat } = await import('expo-image-manipulator');
      const a = res.assets[0];
      const resize = a.width > a.height ? { width: Math.min(a.width || 1280, 1280) } : { height: Math.min(a.height || 1280, 1280) };
      const small = await manipulateAsync(a.uri, [{ resize }], { compress: 0.7, format: SaveFormat.JPEG, base64: true });
      setPhoto(small.uri);
      if (!small.base64) throw new Error('Não deu para ler a imagem.');
      const r = await fn.mealVision(small.base64, 'image/jpeg');
      setUsed(usage - r.remainingToday);
      const food = (it: { id?: string; name: string }) => (it.id ? foodById(it.id) : undefined) ?? matchFood(it.name);
      setText(''); setSuggested(false);
      setItems(r.items.map((it) => { const f = food(it); return f ? { food: f, grams: it.grams } : null; }).filter((x): x is FoodPortion => !!x));
      setUnmatched(r.items.filter((it) => !food(it)).map((it) => it.name));
      if (!r.items.length) setMsg('Não reconheci alimentos nesta foto. Tente outra mais de perto ou escreva o que comeu.');
      else setMsg('Pesos estimados pela foto. Ajuste antes de salvar.');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Falha na leitura.');
    } finally { setBusy(false); }
  };

  const confirm = () => {
    const date = logged?.date ?? todayISO();
    const id = logged?.id ?? (planned ? `${date}-${planned.id}` : `${date}-${Date.now().toString(36)}`);
    putWithUndo('meals', { id, date, mealId: logged?.mealId ?? planned?.id ?? null, title: logged?.title ?? planned?.title ?? 'Refeição avulsa', items: reviewList, at: logged?.at ?? Date.now() }, logged ? 'Refeição atualizada.' : 'Refeição registrada.');
    if (planned) setBlockStatus(date, `meal-${planned.id}`, 'feito', 'Refeição registrada.');
    goBack('/dieta');
  };

  const erase = () => {
    if (!logged) return;
    const s = useStore.getState();
    const day = s.data.blocks[logged.date]; const blockId = `meal-${logged.mealId}`;
    const mark = (status: 'pendente' | 'feito') => { const d = useStore.getState().data.blocks[logged.date]; if (d) useStore.getState().put('blocks', { ...d, blocks: d.blocks.map((b) => b.id === blockId ? { ...b, status } : b) }); };
    const wasDone = !!logged.mealId && !!day?.blocks.some((b) => b.id === blockId && b.status === 'feito');
    s.remove('meals', logged.id); if (wasDone) mark('pendente');
    s.showToast('Refeição apagada.', () => { useStore.getState().put('meals', logged); if (wasDone) mark('feito'); });
    goBack('/dieta');
  };

  return (
    <Screen footer={
      <View>
        <Txt center num style={{ marginBottom: 12 }}><Muted size={13} num>Proteína {Math.round(totals.proteinG)} g · Carboidrato {Math.round(totals.carbsG)} g · Gordura {Math.round(totals.fatG)} g</Muted></Txt>
        <Row style={{ gap: 10 }}>
          <Button title="Guardar" variant="ghost" small disabled={!reviewList.length} onPress={() => setName(reviewList.map((i) => i.food.name.split(',')[0]).slice(0, 3).join(', '))} />
          <Button title={reviewList.length ? `Salvar, ${fmtInt(totals.kcal)} kcal` : 'Salvar'} flex onPress={confirm} disabled={!reviewList.length} />
        </Row>
      </View>
    }>
      <TopBar title={logged ? logged.title : planned ? `Registrar ${planned.title.toLowerCase()}` : 'Registrar refeição'} note={used ? `Leituras de foto hoje: ${quota.label}` : undefined} onBack={() => goBack('/dieta')} right={logged ? <IconButton name="trash-outline" label="Apagar refeição" color={colors.onPrimary} onPress={erase} /> : undefined} />
      <Gap h={14} />
      <Row accessibilityRole="tablist" style={{ backgroundColor: colors.surface3, borderRadius: radius.md, padding: 3 }}>
        {(['foto', 'galeria', 'texto'] as Mode[]).map((m) => (
          <Pressable key={m} onPress={() => { setMode(m); if (m !== 'texto') void pickImage(m); }} accessibilityRole="tab" aria-selected={mode === m}
            style={{ flex: 1, height: 44, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: mode === m ? colors.text : 'transparent' }}>
            <Txt weight="semibold" color={mode === m ? colors.onLight : colors.textMuted}>{m[0].toUpperCase() + m.slice(1)}</Txt>
          </Pressable>
        ))}
      </Row>
      <Gap h={14} />
      {photo && mode !== 'texto' ? <Image source={{ uri: photo }} accessibilityLabel="Foto da refeição" resizeMode="cover" style={{ width: '100%', height: 190, borderRadius: radius.card, marginBottom: 14 }} /> : null}
      {mode === 'texto' ? (
        <Field label="O que você comeu" value={text} onChangeText={setText} multiline placeholder="150 g frango grelhado, 120 g arroz branco e salada" />
      ) : photo && !busy ? <Button title={mode === 'foto' ? 'Tirar outra foto' : 'Escolher outra foto'} variant="ghost" small onPress={() => pickImage(mode)} /> : (
        <Card>
          <Muted>{busy ? 'Lendo a foto…' : 'Fotografe o prato de cima, com a comida inteira aparecendo. Você confere os alimentos e pesos abaixo.'}</Muted>
          {!busy && <><Gap h={10} /><Button title={mode === 'foto' ? 'Tirar outra foto' : 'Escolher outra foto'} variant="outline" small onPress={() => pickImage(mode)} /></>}
        </Card>
      )}
      {msg ? <Txt color={colors.textMuted} style={{ marginTop: 8 }}>{msg}</Txt> : null}
      <Txt size={19} weight="semibold" style={{ marginTop: 22, marginBottom: 10 }}>Confira os alimentos</Txt>
      {reviewList.length === 0 ? <Muted>Escreva o que comeu, leia um código ou use uma refeição salva.</Muted> : reviewList.map((it, i) => {
        const n = nutrientsOf([it]);
        return (
          <View key={`${it.food.id}-${i}`} style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.border }}>
            <Row style={{ gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Txt numberOfLines={2}>{it.food.name}</Txt>
                <Muted size={12} num>{fmtInt(n.kcal)} kcal · {Math.round(n.proteinG)} g proteína</Muted>
              </View>
              <Row style={{ backgroundColor: colors.surface, borderRadius: radius.md }}>
                <Pressable onPress={() => editGrams(i, -10)} accessibilityRole="button" accessibilityLabel={`Menos 10 g de ${it.food.name}`} 
                  style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="remove" size={16} /></Pressable>
                <Txt num weight="semibold" style={{ minWidth: 48, textAlign: 'center' }}>{it.grams} g</Txt>
                <Pressable onPress={() => editGrams(i, 10)} accessibilityRole="button" accessibilityLabel={`Mais 10 g de ${it.food.name}`} 
                  style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="add" size={16} /></Pressable>
              </Row>
              <Pressable accessibilityRole="button" onPress={() => removeItem(i)} accessibilityLabel={`Remover ${it.food.name}`} hitSlop={8}><Icon name="close" color={colors.textMuted} /></Pressable>
            </Row>
          </View>
        );
      })}
      <Pressable onPress={() => router.push({ pathname: '/dieta/taco', params: { pick: '1', meal: meal ?? '' } })} accessibilityRole="button" style={{ marginTop: 12 }}>
        <Row style={{ gap: 8 }}><Icon name="add" /><Txt weight="medium">Adicionar alimento</Txt></Row>
      </Pressable>
      {(text.trim() ? parsed?.unmatched ?? [] : unmatched).length ? (
        <Muted size={13}>Sem correspondência na tabela TACO, adicione à mão: {(text.trim() ? parsed?.unmatched ?? [] : unmatched).join(', ')}</Muted>
      ) : null}
      <Row style={{ gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
        <Button title="Código de barras" icon="barcode-outline" variant="ghost" small onPress={() => router.push({ pathname: '/dieta/codigo', params: { meal: meal ?? '' } })} />
        <Button title="Receitas" icon="restaurant-outline" variant="ghost" small onPress={() => router.push({ pathname: '/dieta/receitas', params: { pick: '1', meal: meal ?? '' } })} />
      </Row>
      <Section title="Só as calorias" />
      <Row style={{ gap: 10 }}><View style={{ flex: 1 }}><Field label="Calorias" value={quick} onChangeText={setQuick} placeholder="Ex.: 350" keyboardType="numeric" /></View>
        <Button title="Somar" variant="outline" disabled={!(Number(quick) >= 1 && Number(quick) <= 5000)} onPress={() => {
          join([{ food: { id: 'livre', name: 'Calorias avulsas', kcal: Math.round(Number(quick)), proteinG: 0, carbsG: 0, fatG: 0 }, grams: 100 }]); setQuick('');
        }} /></Row>
      {saved.length ? <><Section title="Suas refeições salvas" />{saved.map((m) => (
        <Row key={m.id} style={{ minHeight: 60, gap: 10, borderBottomWidth: 1, borderColor: colors.border }}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Usar ${m.title}`} style={{ flex: 1 }} onPress={() => join(m.items)}><Txt weight="medium" numberOfLines={1}>{m.title}</Txt><Muted size={13} num>{fmtInt(nutrientsOf(m.items).kcal)} kcal · {Math.round(nutrientsOf(m.items).proteinG)} g de proteína</Muted></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`Apagar ${m.title}`} hitSlop={12} onPress={() => { const s = useStore.getState(); s.remove('saved_meals', m.id); s.showToast('Refeição salva apagada.', () => useStore.getState().put('saved_meals', m)); }}><Icon name="trash-outline" size={18} color={colors.textMuted} /></Pressable>
        </Row>))}</> : null}
      <Sheet visible={name !== null} onClose={() => setName(null)}>
        <Txt size={22} weight="bold">Salvar para repetir</Txt><Gap />
        <Field label="Nome da refeição" value={name ?? ''} onChangeText={setName} autoFocus /><Gap />
        <Button title="Salvar" disabled={!name?.trim()} onPress={() => { putWithUndo('saved_meals', { id: newId(), title: name!.trim(), items: reviewList }, 'Refeição salva.'); setName(null); }} />
      </Sheet>
    </Screen>
  );
}
