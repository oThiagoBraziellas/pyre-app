import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { aiQuota, nutrientsOf, parseMeal } from '@/engines';
import type { FoodPortion } from '@/engines/types';
import { apiConfigured, fn } from '@/integration/api';
import { putWithUndo, useStore } from '@/state/store';
import { findFood, TACO } from '@/state/taco';
import { fmtInt, todayISO } from '@/state/time';
import { Button, Card, Field, Gap, Icon, IconButton, LogoP, Muted, ProgressTop, Row, Screen, Txt } from '@/ui/components';
import { setBlockStatus } from '@/ui/hooks';
import { colors, radius } from '@/ui/theme';

type Mode = 'foto' | 'galeria' | 'texto' | 'voz';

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

  const pickImage = async () => {
    setMsg(null);
    if (!quota.allowed) { setMsg('Limite diário de leituras atingido.'); return; }
    if (!apiConfigured() || !useStore.getState().auth) { setMsg('Leitura por foto precisa de conta e conexão. Use texto ou voz.'); return; }
    let picker: typeof import('expo-image-picker');
    try { picker = await import('expo-image-picker'); } catch { setMsg('Câmera indisponível neste build.'); return; }
    const res = mode === 'foto'
      ? await picker.launchCameraAsync({ base64: true, quality: 0.6 })
      : await picker.launchImageLibraryAsync({ base64: true, quality: 0.6, mediaTypes: ['images'] });
    if (res.canceled || !res.assets[0]?.base64) return;
    setBusy(true);
    try {
      const r = await fn.mealVision(res.assets[0].base64, res.assets[0].mimeType ?? 'image/jpeg');
      setUsed(usage - r.remainingToday);
      const found = r.items.map((it) => { const f = findFood(it.name); return f ? { food: f, grams: it.grams } : null; }).filter((x): x is FoodPortion => !!x);
      setItems(found);
      setUnmatched(r.items.filter((it) => !findFood(it.name)).map((it) => it.name));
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
    router.back();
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
        <IconButton name="chevron-back" label="Voltar" onPress={() => router.back()} />
        <View style={{ flex: 1, alignItems: 'center' }}><LogoP size={28} /></View>
        <View style={{ width: 44 }} />
      </Row>
      <Txt size={30} weight="bold">{planned ? `Registrar ${planned.title.toLowerCase()}` : 'Registrar refeição'}</Txt>
      <Muted num>• {quota.label} leituras hoje</Muted>
      <Gap h={14} />
      <Row style={{ backgroundColor: colors.surface, borderRadius: radius.pill, padding: 4 }}>
        {(['foto', 'galeria', 'texto', 'voz'] as Mode[]).map((m) => (
          <Pressable key={m} onPress={() => { setMode(m); if (m === 'foto' || m === 'galeria') void pickImage(); }} accessibilityRole="tab" accessibilityState={{ selected: mode === m }}
            style={{ flex: 1, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: mode === m ? colors.text : 'transparent' }}>
            <Txt weight="semibold" color={mode === m ? colors.onPrimary : colors.textMuted}>{m[0].toUpperCase() + m.slice(1)}</Txt>
          </Pressable>
        ))}
      </Row>
      <Gap h={14} />
      {mode === 'texto' || mode === 'voz' ? (
        <View>
          <Field value={text} onChangeText={setText} multiline placeholder={mode === 'voz' ? 'Toque no microfone do teclado e dite: "150g frango grelhado e 120g arroz"' : '150g frango grelhado, 120g arroz branco e salada'} />
          <View style={{ position: 'absolute', right: 12, bottom: 12, width: 44, height: 44, borderRadius: 22, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="mic" color={colors.text} />
          </View>
        </View>
      ) : (
        <Card><Muted>{busy ? 'Lendo a foto…' : 'Escolha uma foto do prato. O resultado passa pela revisão TACO abaixo.'}</Muted></Card>
      )}
      {msg ? <Txt color={colors.accent} style={{ marginTop: 8 }}>{msg}</Txt> : null}
      <Txt size={19} weight="bold" style={{ marginTop: 22, marginBottom: 10 }}>Revisão TACO</Txt>
      {reviewList.length === 0 ? <Muted>Nenhum alimento ainda.</Muted> : reviewList.map((it, i) => {
        const n = nutrientsOf([it]);
        return (
          <Card key={`${it.food.id}-${i}`} style={{ marginBottom: 8, paddingVertical: 12 }}>
            <Row style={{ gap: 8 }}>
              <Txt style={{ flex: 1 }} numberOfLines={2}>{it.food.name}</Txt>
              <Pressable onPress={() => editGrams(i, -10)} onLongPress={() => editGrams(i, 10)} accessibilityLabel="Gramas: toque reduz 10 g, pressione longo aumenta"
                style={{ backgroundColor: colors.surface3, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
                <Txt size={13} num>{it.grams} g</Txt>
              </Pressable>
              <Muted size={13} num style={{ width: 92, textAlign: 'right' }}>{fmtInt(n.kcal)} kcal · {Math.round(n.proteinG)}g P</Muted>
              <Pressable onPress={() => removeItem(i)} accessibilityLabel={`Remover ${it.food.name}`} hitSlop={8}><Icon name="close" color={colors.textMuted} /></Pressable>
            </Row>
          </Card>
        );
      })}
      {(text.trim() ? parsed?.unmatched ?? [] : unmatched).length ? (
        <Muted size={13}>Não encontrado na TACO: {(text.trim() ? parsed?.unmatched ?? [] : unmatched).join(', ')}</Muted>
      ) : null}
      <Pressable onPress={() => router.push({ pathname: '/dieta/taco', params: { pick: '1', meal: meal ?? '' } })} accessibilityRole="button" style={{ marginTop: 12 }}>
        <Row style={{ gap: 8 }}><Icon name="add" color={colors.accent} /><Txt color={colors.accent} size={16}>Adicionar alimento (TACO)</Txt></Row>
      </Pressable>
    </Screen>
  );
}
