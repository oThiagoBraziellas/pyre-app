import React, { useMemo, useState } from 'react';
import { Platform, Pressable, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { goBack } from '@/ui/nav';
import { search } from '@/engines';
import type { SearchDoc, SearchKind } from '@/engines/types';
import { useStore } from '@/state/store';
import { TACO } from '@/state/taco';
import { hm } from '@/state/time';
import { minOfDay } from '@/state/plan';
import { Card, Gap, Icon, Label, Muted, Row, Screen, Txt } from '@/ui/components';
import { colors, font, radius } from '@/ui/theme';

const TITLES: Record<SearchKind, string> = { treino: 'Fichas de treino', alimento: 'Refeições e alimentos', estudo: 'Matérias & Cartões SM-2', evento: 'Eventos da agenda' };

export default function Busca() {
  const [q, setQ] = useState('');
  const data = useStore((s) => s.data);
  const docs = useMemo<SearchDoc[]>(() => {
    const out: SearchDoc[] = [];
    for (const t of Object.values(data.templates)) {
      out.push({ id: `tpl:${t.id}`, kind: 'treino', title: `Treino ${t.letter} — ${t.title}`, subtitle: `${t.exercises.length} exercícios · ~${t.estMin} min` });
      for (const e of t.exercises) out.push({ id: `ex:${t.id}:${e.id}`, kind: 'treino', title: e.name, subtitle: `Treino ${t.letter} · ${e.muscle} · ${e.sets.length}x${e.sets[0]?.reps ?? ''}${e.sets[0]?.weightKg ? ` · ${e.sets[0].weightKg} kg` : ''}` });
    }
    for (const f of TACO) out.push({ id: `food:${f.id}`, kind: 'alimento', title: f.name, subtitle: `${Math.round(f.kcal)} kcal · ${Math.round(f.proteinG)}g P · TACO 100g` });
    for (const s of Object.values(data.subjects)) out.push({ id: `sub:${s.id}`, kind: 'estudo', title: s.name, subtitle: `Matéria · peso ${s.weight}` });
    for (const c of Object.values(data.cards)) out.push({ id: `card:${c.subjectId}`, kind: 'estudo', title: c.front, subtitle: `Cartão SM-2 · ${data.subjects[c.subjectId]?.name ?? ''}` });
    for (const e of Object.values(data.events)) out.push({ id: `ev:${e.id}`, kind: 'evento', title: e.title, subtitle: `${hm(minOfDay(e.start))} – ${hm(minOfDay(e.end))} · ${e.source === 'ical' ? 'iCal' : 'Local'}` });
    return out;
  }, [data.templates, data.subjects, data.cards, data.events]);
  const groups = q.trim() ? search(docs, q, 5) : [];

  const open = (d: SearchDoc) => {
    const [kind, id] = d.id.split(':');
    if (kind === 'tpl' || kind === 'ex') router.push(`/treino/ficha/${id}`);
    else if (kind === 'food') router.push('/dieta/taco');
    else if (kind === 'sub' || kind === 'card') router.push(`/estudos/materia/${id}`);
    else router.push('/agenda');
  };

  return (
    <Screen>
      <Txt size={30} weight="bold" style={{ marginTop: 24 }}>Busca Global</Txt>
      <Row style={{ gap: 12, marginTop: 14 }}>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderColor: q ? colors.accent : colors.border, borderRadius: radius.md, paddingHorizontal: 14, height: 52, backgroundColor: colors.surface }}>
          <Icon name="search" color={colors.textMuted} />
          <TextInput value={q} onChangeText={setQ} autoFocus placeholder="Treino, alimento, matéria, evento" placeholderTextColor={colors.textDim} accessibilityLabel="Buscar"
            style={{ flex: 1, color: colors.text, fontFamily: font.regular, fontSize: 17, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null) }} autoCapitalize="none" />
          {q ? <Pressable onPress={() => setQ('')} accessibilityLabel="Limpar"><Icon name="close-circle" color={colors.textMuted} /></Pressable> : null}
        </View>
        <Pressable onPress={() => goBack()} accessibilityRole="button"><Txt size={17} color={colors.accent}>Cancelar</Txt></Pressable>
      </Row>
      <Row style={{ gap: 8, marginTop: 12, alignSelf: 'flex-start', borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 }}>
        <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.accent }} /><Muted size={13}>Busca instantânea local · offline</Muted>
      </Row>
      <Gap h={8} />
      {q.trim() && groups.length === 0 ? <Muted style={{ marginTop: 20 }}>Nada encontrado para “{q}”.</Muted> : null}
      {groups.map((g) => (
        <View key={g.kind} style={{ marginTop: 18 }}>
          <Label>{TITLES[g.kind]}</Label>
          <Gap h={8} />
          <Card style={{ padding: 0 }}>
            {g.items.map((d, i) => (
              <Pressable key={d.id + i} onPress={() => open(d)} accessibilityRole="button" style={{ padding: 16, borderTopWidth: i ? 1 : 0, borderColor: colors.border, flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ flex: 1 }}><Txt size={17} weight="semibold">{d.title}</Txt>{d.subtitle ? <Muted size={14} num>{d.subtitle}</Muted> : null}</View>
                <Icon name="chevron-forward" color={colors.textDim} />
              </Pressable>
            ))}
          </Card>
        </View>
      ))}
    </Screen>
  );
}
