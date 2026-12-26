import React, { useMemo, useState } from 'react';
import { Platform, Pressable, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { goBack } from '@/ui/nav';
import { search } from '@/engines';
import type { SearchDoc, SearchKind } from '@/engines/types';
import { useStore } from '@/state/store';
import { EXERCISES } from '@/state/catalog';
import { TACO } from '@/state/taco';
import { hm } from '@/state/time';
import { minOfDay } from '@/state/plan';
import { Gap, Icon, Section, Muted, Row, Screen, Txt } from '@/ui/components';
import { ExerciseThumb } from '@/ui/figure';
import { PyreEmpty } from '@/ui/mascot';
import { colors, font, radius } from '@/ui/theme';

const TITLES: Record<SearchKind, string> = { treino: 'Fichas e exercícios', alimento: 'Refeições e alimentos', estudo: 'Matérias e cartões', evento: 'Eventos da agenda' };

export default function Busca() {
  const [q, setQ] = useState('');
  const data = useStore((s) => s.data);
  const docs = useMemo<SearchDoc[]>(() => {
    const out: SearchDoc[] = [];
    for (const t of Object.values(data.templates)) {
      out.push({ id: `tpl:${t.id}`, kind: 'treino', title: `Treino ${t.letter} · ${t.title}`, subtitle: `${t.exercises.length} exercícios · ~${t.estMin} min` });
      for (const e of t.exercises) out.push({ id: `ex:${t.id}:${e.id}`, kind: 'treino', title: e.name, subtitle: `Treino ${t.letter} · ${e.muscle} · ${e.sets.length}x${e.sets[0]?.reps ?? ''}${e.sets[0]?.weightKg ? ` · ${e.sets[0].weightKg} kg` : ''}` });
    }
    for (const e of EXERCISES) out.push({ id: `cat:${e.key}`, kind: 'treino', title: e.name, subtitle: `Como fazer · ${e.muscle} · ${e.equip}` });
    for (const f of TACO) out.push({ id: `food:${f.id}`, kind: 'alimento', title: f.name, subtitle: `${Math.round(f.kcal)} kcal · ${Math.round(f.proteinG)}g P · TACO 100g` });
    for (const s of Object.values(data.subjects)) out.push({ id: `sub:${s.id}`, kind: 'estudo', title: s.name, subtitle: `Matéria · peso ${s.weight}` });
    for (const c of Object.values(data.cards)) out.push({ id: `card:${c.subjectId}`, kind: 'estudo', title: c.front, subtitle: `Cartão · ${data.subjects[c.subjectId]?.name ?? ''}` });
    for (const e of Object.values(data.events)) out.push({ id: `ev:${e.id}`, kind: 'evento', title: e.title, subtitle: `${hm(minOfDay(e.start))} – ${hm(minOfDay(e.end))} · ${e.source === 'ical' ? 'iCal' : 'Local'}` });
    return out;
  }, [data.templates, data.subjects, data.cards, data.events]);
  const groups = q.trim() ? search(docs, q, 5) : [];

  const open = (d: SearchDoc) => {
    const [kind, id] = d.id.split(':');
    if (kind === 'tpl' || kind === 'ex') router.push(`/treino/ficha/${id}`);
    else if (kind === 'cat') router.push(`/treino/exercicio/${id}`);
    else if (kind === 'food') router.push('/dieta/taco');
    else if (kind === 'sub' || kind === 'card') router.push(`/estudos/materia/${id}`);
    else router.push('/agenda');
  };

  return (
    <Screen>
      <Txt size={26} weight="semibold" style={{ marginTop: 20 }}>Busca</Txt>
      <Row style={{ gap: 12, marginTop: 14 }}>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: q ? colors.textDim : colors.border, borderRadius: radius.md, paddingHorizontal: 14, height: 52, backgroundColor: colors.surface }}>
          <Icon name="search" color={colors.textMuted} />
          <TextInput testID="composer" value={q} onChangeText={setQ} autoFocus placeholder="Treino, alimento, evento" placeholderTextColor={colors.textDim} accessibilityLabel="Buscar"
            style={{ flex: 1, minWidth: 0, color: colors.text, fontFamily: font.regular, fontSize: 17, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null) }} autoCapitalize="none" />
          {q ? <Pressable onPress={() => setQ('')} accessibilityLabel="Limpar"><Icon name="close-circle" color={colors.textMuted} /></Pressable> : null}
        </View>
        <Pressable onPress={() => goBack()} accessibilityRole="button"><Txt weight="medium">Cancelar</Txt></Pressable>
      </Row>
      <Gap h={8} />
      {!q.trim() ? <PyreEmpty move="celular">Procure um exercício, alimento, ficha ou evento.</PyreEmpty> : null}
      {q.trim() && groups.length === 0 ? <PyreEmpty move="procurar">{`Nada encontrado para “${q}”.`}</PyreEmpty> : null}
      {groups.map((g) => (
        <View key={g.kind} style={{ }}>
          <Section title={TITLES[g.kind]} />
          <View>
            {g.items.map((d, i) => (
              <Pressable key={d.id + i} onPress={() => open(d)} accessibilityRole="button" style={{ paddingVertical: 14, borderBottomWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                {d.id.startsWith('cat:') ? <ExerciseThumb name={d.title} size={52} /> : null}
                <View style={{ flex: 1 }}><Txt weight="medium">{d.title}</Txt>{d.subtitle ? <Muted size={13} num>{d.subtitle}</Muted> : null}</View>
                <Icon name="chevron-forward" color={colors.textDim} />
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </Screen>
  );
}
