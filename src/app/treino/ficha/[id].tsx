import React, { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import type { PlanExercise, WorkoutTemplate } from '@/engines/types';
import { EXERCISES, estimateMinutes, toPlanExercise } from '@/state/catalog';
import { useList, useStore } from '@/state/store';
import { Button, Card, Chip, Gap, Icon, IconButton, Muted, Row, Screen, Sheet, Txt } from '@/ui/components';
import { Mannequin } from '@/ui/Mannequin';
import { colors, font, radius } from '@/ui/theme';

function Stepper({ label, value, onChange, step = 1, min = 0, unit = '' }: { label: string; value: number; onChange: (v: number) => void; step?: number; min?: number; unit?: string }) {
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Muted size={12}>{label}</Muted>
      <Row style={{ gap: 6, marginTop: 4 }}>
        <IconButton name="remove" label={`Diminuir ${label}`} onPress={() => onChange(Math.max(min, +(value - step).toFixed(1)))} />
        <Txt num weight="bold" style={{ minWidth: 40, textAlign: 'center' }}>{value}{unit}</Txt>
        <IconButton name="add" label={`Aumentar ${label}`} onPress={() => onChange(+(value + step).toFixed(1))} />
      </Row>
    </View>
  );
}

export default function EditarFicha() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const existing = useStore((s) => s.data.templates[id]);
  const all = useList('templates');
  const put = useStore((s) => s.put);
  const remove = useStore((s) => s.remove);
  const toast = useStore((s) => s.showToast);
  const nextLetter = (['A', 'B', 'C', 'D'] as const).find((l) => !all.some((t) => t.letter === l));
  const [tpl, setTpl] = useState<WorkoutTemplate>(() => existing ?? { id: `tpl-${Date.now().toString(36)}`, letter: nextLetter ?? 'D', title: '', muscles: [], exercises: [], estMin: 0 });
  const [open, setOpen] = useState<string | null>(null);
  const [picker, setPicker] = useState(false);

  const setEx = (exId: string, fn: (e: PlanExercise) => PlanExercise) => setTpl((t) => ({ ...t, exercises: t.exercises.map((e) => (e.id === exId ? fn(e) : e)) }));
  const move = (i: number, d: number) => setTpl((t) => {
    const ex = [...t.exercises]; const j = i + d; if (j < 0 || j >= ex.length) return t;
    [ex[i], ex[j]] = [ex[j], ex[i]]; return { ...t, exercises: ex };
  });
  const save = () => {
    const muscles = Array.from(new Set(tpl.exercises.map((e) => e.muscle)));
    put('templates', { ...tpl, title: tpl.title.trim() || muscles.join(' e '), muscles, estMin: estimateMinutes(tpl.exercises) });
    toast('Ficha salva.');
    router.back();
  };

  return (
    <Screen footer={<Button title="Salvar" onPress={save} disabled={!tpl.exercises.length} />}>
      <Row style={{ paddingVertical: 12 }}>
        <Pressable onPress={() => router.back()} accessibilityRole="button"><Row style={{ gap: 6 }}><Icon name="arrow-back" /><Txt size={17}>Cancelar</Txt></Row></Pressable>
        <Txt size={20} weight="bold" center style={{ flex: 1 }}>{existing ? 'Editar Ficha' : 'Nova Ficha'}</Txt>
        {existing && all.length > 1 ? <IconButton name="trash-outline" label="Excluir ficha" color={colors.accent} onPress={() => { remove('templates', tpl.id); toast('Ficha excluída.', () => put('templates', existing)); router.back(); }} /> : <View style={{ width: 44 }} />}
      </Row>
      <Card>
        <Muted>Título do Treino</Muted>
        <Row style={{ gap: 8, marginTop: 6 }}>
          <Txt size={24} weight="bold">Treino {tpl.letter} —</Txt>
          <TextInput value={tpl.title} onChangeText={(t) => setTpl({ ...tpl, title: t })} placeholder="Nome" placeholderTextColor={colors.textDim} accessibilityLabel="Título"
            style={{ flex: 1, color: colors.text, fontFamily: font.bold, fontSize: 24 }} />
        </Row>
        <Row style={{ gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
          {Array.from(new Set(tpl.exercises.map((e) => e.muscle))).map((m) => <Chip key={m} label={m} tone="accent" />)}
        </Row>
      </Card>
      <Muted style={{ marginTop: 22, marginBottom: 10 }}>Exercícios</Muted>
      {tpl.exercises.map((e, i) => {
        const s0 = e.sets[0];
        return (
          <Card key={e.id} style={{ marginBottom: 10 }}>
            <Pressable onPress={() => setOpen(open === e.id ? null : e.id)} accessibilityRole="button">
              <Row style={{ gap: 12 }}>
                <Mannequin k={e.mannequinKey} size={52} />
                <View style={{ flex: 1 }}>
                  <Txt size={17} weight="semibold">{e.name}</Txt>
                  <Row style={{ gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                    <Chip label={`${e.sets.length} séries`} />
                    <Chip label={`${e.repsLabel === '8-10' ? '8-10' : s0?.reps} reps`} />
                    <Chip label={s0?.weightKg == null ? 'PC' : `${s0.weightKg} kg`} />
                    <Chip label={`${s0?.restSec}s`} />
                  </Row>
                </View>
                <Icon name={open === e.id ? 'chevron-up' : 'chevron-forward'} color={colors.textMuted} />
              </Row>
            </Pressable>
            {open === e.id && s0 ? (
              <View style={{ marginTop: 14, gap: 12 }}>
                <Row>
                  <Stepper label="Séries" value={e.sets.length} min={1} onChange={(n) => setEx(e.id, (x) => ({ ...x, sets: Array.from({ length: n }, (_, k) => x.sets[k] ?? x.sets[x.sets.length - 1]) }))} />
                  <Stepper label="Reps" value={s0.reps} min={1} onChange={(n) => setEx(e.id, (x) => ({ ...x, sets: x.sets.map((s) => ({ ...s, reps: n })) }))} />
                </Row>
                <Row>
                  <Stepper label="Carga" unit=" kg" step={2.5} value={s0.weightKg ?? 0} onChange={(n) => setEx(e.id, (x) => ({ ...x, repsLabel: n === 0 ? 'PC' : undefined, sets: x.sets.map((s) => ({ ...s, weightKg: n === 0 ? null : n })) }))} />
                  <Stepper label="Descanso" unit="s" step={15} min={0} value={s0.restSec} onChange={(n) => setEx(e.id, (x) => ({ ...x, sets: x.sets.map((s) => ({ ...s, restSec: n })) }))} />
                </Row>
                <Row style={{ gap: 8 }}>
                  <Button title="Subir" icon="arrow-up" variant="ghost" small flex onPress={() => move(i, -1)} />
                  <Button title="Descer" icon="arrow-down" variant="ghost" small flex onPress={() => move(i, 1)} />
                  <Button title="Remover" variant="danger" small flex onPress={() => setTpl((t) => ({ ...t, exercises: t.exercises.filter((x) => x.id !== e.id) }))} />
                </Row>
              </View>
            ) : null}
          </Card>
        );
      })}
      <Pressable accessibilityRole="button" onPress={() => setPicker(true)} style={{ borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radius.lg, height: 64, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }}>
        <Icon name="add" color={colors.accent} /><Txt size={18} weight="semibold" color={colors.accent}>Adicionar exercício</Txt>
      </Pressable>
      <Gap h={20} />
      <Sheet visible={picker} onClose={() => setPicker(false)}>
        <Txt size={20} weight="bold">Adicionar exercício</Txt>
        <Gap />
        <ScrollView style={{ maxHeight: 460 }}>
          {EXERCISES.map((e) => (
            <Pressable key={e.key} accessibilityRole="button" onPress={() => { setTpl((t) => ({ ...t, exercises: [...t.exercises, toPlanExercise(e, 3)] })); setPicker(false); }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderBottomWidth: 1, borderColor: colors.border }}>
              <Mannequin k={e.mannequin} size={44} />
              <View style={{ flex: 1 }}><Txt weight="semibold">{e.name}</Txt><Muted size={13}>{e.muscle}</Muted></View>
              <Icon name="add-circle-outline" color={colors.accent} />
            </Pressable>
          ))}
        </ScrollView>
      </Sheet>
    </Screen>
  );
}
