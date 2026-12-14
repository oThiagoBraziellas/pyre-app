import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { goBack } from '@/ui/nav';
import { aiQuota, nutrientsOf, parseMeal } from '@/engines';
import type { FoodPortion } from '@/engines/types';
import { apiConfigured, fn } from '@/integration/api';
import { putWithUndo, useStore } from '@/state/store';
import { foodById, matchFood, TACO } from '@/state/taco';
import { fmtInt, todayISO } from '@/state/time';
import { Button, Card, Field, Gap, Icon, IconButton, LogoP, Muted, ProgressTop, Row, Screen, Txt } from '@/ui/components';
import { setBlockStatus } from '@/ui/hooks';
import { colors, radius } from '@/ui/theme';

type Mode = 'foto' | 'galeria' | 'texto';

export default function Registrar() {
  const { meal, add } = useLocalSearchParams<{ meal?: string; add?: string }>();
  const planned = useStore((s) => (meal ? s.data.mealplan[meal] : undefined));
  const usage = useStore((s) => s.data.settings.main?.aiDailyLimit ?? 5);
  const [mode, setMode] = useState<Mode>('texto');
  const [text, setText] = useState('');
  const [items, setItems] = useState<FoodPortion[]>(planned?.option.items ?? []);
  const [unmatched, setUnmatched] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [used, setUsed] = useState(0);

  // alimento vindo do catálogo TACO
  useEffect(() => {
    if (!add) return;
    const [id, g] = add.split(':');
    const f = TACO.find((x) => x.id === id);
    if (f) setItems((cur) => [...cur, { food: f, grams: Number(g) || 100 }]);
  }, [add]);

  const parsed = useMemo(() => (text.trim() ? parseMeal(text, TACO) : null), [text]);
  const reviewList = text.trim() && parsed ? parsed.items : items;
  const totals = nutrientsOf(reviewList);
  const quota = aiQuota(used, usage);

  const useParsed = () => { if (parsed) { setItems(parsed.items); setUnmatched(parsed.unmatched); setText(''); } };
  const editGrams = (i: number, d: number) => {
    if (text.trim()) useParsed();
    setItems((cur) => cur.map((x, k) => (k === i ? { ...x, grams: Math.max(5, x.grams + d) } : x)));
  };
  const removeItem = (i: number) => { if (text.trim()) useParsed(); setItems((cur) => cur.filter((_, k) => k !== i)); };

  const pickImage = async (source: 'foto' | 'galeria') => {
    setMsg(null);
    if (!quota.allowed) { setMsg('Limite diário de leituras atingido.'); return; }
    const session = useStore.getState().auth;
    if (!apiConfigured() || !session) { setMsg('A leitura por foto precisa de conta e internet. Escreva o que comeu.'); return; }
    if (session.emailVerified === false) { setMsg('Confirme seu e-mail para usar a leitura por foto.'); return; }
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
      if (!small.base64) throw new Error('Não deu para ler a imagem.');
      const r = await fn.mealVision(small.base64, 'image/jpeg');
      setUsed(usage - r.remainingToday);
      const food = (it: { id?: string; name: string }) => (it.id ? foodById(it.id) : undefined) ?? matchFood(it.name);
      setText('');
      setItems(r.items.map((it) => { const f = food(it); return f ? { food: f, grams: it.grams } : null; }).filter((x): x is FoodPortion => !!x));
      setUnmatched(r.items.filter((it) => !food(it)).map((it) => it.name));
      if (!r.items.length) setMsg('Não reconheci alimentos nesta foto. Tente outra mais de perto ou escreva o que comeu.');
      else setMsg('Pesos estimados pela foto. Ajuste antes de confirmar.');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Falha na leitura.');
    } finally { setBusy(false); }
  };

  const confirm = () => {
    const list = text.trim() && parsed ? parsed.items : items;
    const date = todayISO();
    const id = planned ? `${date}-${planned.id}` : `${date}-${Date.now().toString(36)}`;
    putWithUndo('meals', { id, date, mealId: planned?.id ?? null, title: planned?.title ?? 'Refeição avulsa', items: list, at: Date.now() }, 'Refeição registrada.');
    if (planned) setBlockStatus(date, `meal-${planned.id}`, 'feito', 'Refeição registrada.');
    goBack('/dieta');
  };

  return (
    <Screen footer={
      <View>
        <Txt center num style={{ marginBottom: 12 }}><Txt weight="bold">Total:</Txt> <Muted num>{fmtInt(totals.kcal)} kcal · {Math.round(totals.proteinG)}g P · {Math.round(totals.carbsG)}g C · {Math.round(totals.fatG)}g G</Muted></Txt>
        <Button title="Confirmar registro" onPress={confirm} disabled={!reviewList.length} />
      </View>
    }>
      <Gap h={6} /><ProgressTop value={0.6} />
      <Row style={{ paddingVertical: 12 }}>
        <IconButton name="chevron-back" label="Voltar" onPress={() => goBack('/dieta')} />
        <View style={{ flex: 1, alignItems: 'center' }}><LogoP size={28} /></View>
        <View style={{ width: 44 }} />
      </Row>
      <Txt size={30} weight="bold">{planned ? `Registrar ${planned.title.toLowerCase()}` : 'Registrar refeição'}</Txt>
      <Muted num>Leituras de foto hoje: {quota.label}</Muted>
      <Gap h={14} />
      <Row style={{ backgroundColor: colors.surface, borderRadius: radius.pill, padding: 4 }}>
        {(['foto', 'galeria', 'texto'] as Mode[]).map((m) => (
          <Pressable key={m} onPress={() => { setMode(m); if (m !== 'texto') void pickImage(m); }} accessibilityRole="tab" accessibilityState={{ selected: mode === m }}
            style={{ flex: 1, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: mode === m ? colors.text : 'transparent' }}>
            <Txt weight="semibold" color={mode === m ? colors.onPrimary : colors.textMuted}>{m[0].toUpperCase() + m.slice(1)}</Txt>
          </Pressable>
        ))}
      </Row>
      <Gap h={14} />
      {mode === 'texto' ? (
        <Field label="O que você comeu" value={text} onChangeText={setText} multiline placeholder="150 g frango grelhado, 120 g arroz branco e salada" />
      ) : (
        <Card>
          <Muted>{busy ? 'Lendo a foto…' : 'Fotografe o prato de cima, com a comida inteira aparecendo. Você confere os alimentos e pesos abaixo.'}</Muted>
          {!busy && <><Gap h={10} /><Button title={mode === 'foto' ? 'Tirar outra foto' : 'Escolher outra foto'} variant="outline" small onPress={() => pickImage(mode)} /></>}
        </Card>
      )}
      {msg ? <Txt color={colors.textMuted} style={{ marginTop: 8 }}>{msg}</Txt> : null}
      <Txt size={19} weight="bold" style={{ marginTop: 22, marginBottom: 10 }}>Confira os alimentos</Txt>
      {reviewList.length === 0 ? <Muted>Nenhum alimento ainda.</Muted> : reviewList.map((it, i) => {
        const n = nutrientsOf([it]);
        return (
          <Card key={`${it.food.id}-${i}`} style={{ marginBottom: 8, paddingVertical: 12 }}>
            <Row style={{ gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Txt numberOfLines={2}>{it.food.name}</Txt>
                <Muted size={12} num>{fmtInt(n.kcal)} kcal · {Math.round(n.proteinG)} g proteína</Muted>
              </View>
              <Row style={{ gap: 4 }}>
                <Pressable onPress={() => editGrams(i, -10)} accessibilityRole="button" accessibilityLabel={`Menos 10 g de ${it.food.name}`} hitSlop={6}
                  style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: colors.surface3, alignItems: 'center', justifyContent: 'center' }}><Icon name="remove" size={16} /></Pressable>
                <Txt size={13} num style={{ minWidth: 44, textAlign: 'center' }}>{it.grams} g</Txt>
                <Pressable onPress={() => editGrams(i, 10)} accessibilityRole="button" accessibilityLabel={`Mais 10 g de ${it.food.name}`} hitSlop={6}
                  style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: colors.surface3, alignItems: 'center', justifyContent: 'center' }}><Icon name="add" size={16} /></Pressable>
              </Row>
              <Pressable onPress={() => removeItem(i)} accessibilityLabel={`Remover ${it.food.name}`} hitSlop={8}><Icon name="close" color={colors.textMuted} /></Pressable>
            </Row>
          </Card>
        );
      })}
      {(text.trim() ? parsed?.unmatched ?? [] : unmatched).length ? (
        <Muted size={13}>Sem correspondência na tabela TACO, adicione à mão: {(text.trim() ? parsed?.unmatched ?? [] : unmatched).join(', ')}</Muted>
      ) : null}
      <Pressable onPress={() => router.push({ pathname: '/dieta/taco', params: { pick: '1', meal: meal ?? '' } })} accessibilityRole="button" style={{ marginTop: 12 }}>
        <Row style={{ gap: 8 }}><Icon name="add" color={colors.accent} /><Txt color={colors.accent} size={16}>Adicionar alimento</Txt></Row>
      </Pressable>
    </Screen>
  );
}
