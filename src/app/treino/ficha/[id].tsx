import React, { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { goBack } from '@/ui/nav';
import type { PlanExercise, WorkoutTemplate } from '@/engines/types';
import { ExerciseLibrary } from '@/ui/ExerciseLibrary';
import { amount, estimateMinutes, toPlanExercise } from '@/state/catalog';
import { useList, useStore } from '@/state/store';
import { Button, Gap, Icon, IconButton, Muted, Row, Screen, Sheet, Txt } from '@/ui/components';
import { ExerciseThumb } from '@/ui/figure';
import { colors, font } from '@/ui/theme';

function Stepper({ label, value, onChange, step = 1, min = 0, unit = '' }: { label: string; value: number; onChange: (v: number) => void; step?: number; min?: number; unit?: string }) {
  return (
    <View style={{ alignItems: 'center', flex: 1, minWidth: 148 }}>
      <Muted size={12}>{label}</Muted>
      <Row style={{ gap: 6, marginTop: 4 }}>
        <IconButton name="remove" label={`Diminuir ${label}`} onPress={() => onChange(Math.max(min, +(value - step).toFixed(1)))} />
        <Txt num weight="semibold" style={{ minWidth: 40, textAlign: 'center' }}>{value}{unit}</Txt>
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
    goBack('/treino');
  };

  return (
    <Screen footer={<Button title="Salvar" onPress={save} disabled={!tpl.exercises.length} />}>
      <Row style={{ paddingVertical: 12 }}>
        <Pressable onPress={() => goBack('/treino')} accessibilityRole="button"><Row style={{ gap: 6 }}><Icon name="arrow-back" /><Txt size={17}>Cancelar</Txt></Row></Pressable>
        <Txt size={20} weight="semibold" center style={{ flex: 1 }}>{existing ? 'Editar ficha' : 'Nova ficha'}</Txt>
        {existing && all.length > 1 ? <IconButton name="trash-outline" label="Excluir ficha" onPress={() => { remove('templates', tpl.id); toast('Ficha excluída.', () => put('templates', existing)); goBack('/treino'); }} /> : <View style={{ width: 44 }} />}
      </Row>
      <View>
        <Muted>Título do treino</Muted>
        <Row style={{ gap: 8, marginTop: 6 }}>
          <Txt size={24} weight="semibold">{tpl.letter}</Txt>
          <TextInput value={tpl.title} onChangeText={(t) => setTpl({ ...tpl, title: t })} placeholder="Nome" placeholderTextColor={colors.textDim} accessibilityLabel="Título"
            style={{ flex: 1, minWidth: 0, color: colors.text, fontFamily: font.semibold, fontSize: 24 }} />
        </Row>
        {tpl.exercises.length > 0 && <Muted size={13}>{Array.from(new Set(tpl.exercises.map((e) => e.muscle))).join(' · ')}</Muted>}
      </View>
      <Muted style={{ marginTop: 22, marginBottom: 10 }}>Exercícios</Muted>
      {tpl.exercises.map((e, i) => {
        const s0 = e.sets[0];
        return (
          <View key={e.id} style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.border }}>
            <Pressable onPress={() => setOpen(open === e.id ? null : e.id)} accessibilityRole="button">
              <Row style={{ gap: 12 }}>
                <ExerciseThumb name={e.name} size={56} />
                <View style={{ flex: 1 }}>
                  <Txt weight="medium">{e.name}</Txt>
                  <Muted size={13} num>{[`${e.sets.length} × ${e.repsLabel === '8-10' ? '8-10' : amount(e.name, s0?.reps ?? 0, true)}`, s0?.weightKg == null ? 'peso corporal' : `${s0.weightKg} kg`, e.pair && i < tpl.exercises.length - 1 ? 'direto para o próximo' : `${s0?.restSec} s de descanso`].join(' · ')}</Muted>
                </View>
                <Icon name={open === e.id ? 'chevron-up' : 'chevron-forward'} color={colors.textMuted} />
              </Row>
            </Pressable>
            {open === e.id && s0 ? (
              <View style={{ marginTop: 14, gap: 12 }}>
                <Row style={{ flexWrap: 'wrap', gap: 12 }}>
                  <Stepper label="Séries" value={e.sets.length} min={1} onChange={(n) => setEx(e.id, (x) => ({ ...x, sets: Array.from({ length: n }, (_, k) => x.sets[k] ?? x.sets[x.sets.length - 1]) }))} />
                  <Stepper label="Repetições ou tempo" value={s0.reps} min={1} onChange={(n) => setEx(e.id, (x) => ({ ...x, sets: x.sets.map((s) => ({ ...s, reps: n })) }))} />
                </Row>
                <Row style={{ flexWrap: 'wrap', gap: 12 }}>
                  <Stepper label="Carga" unit=" kg" step={2.5} value={s0.weightKg ?? 0} onChange={(n) => setEx(e.id, (x) => ({ ...x, repsLabel: n === 0 ? 'PC' : undefined, sets: x.sets.map((s) => ({ ...s, weightKg: n === 0 ? null : n })) }))} />
                  <Stepper label="Descanso" unit="s" step={15} min={0} value={s0.restSec} onChange={(n) => setEx(e.id, (x) => ({ ...x, sets: x.sets.map((s) => ({ ...s, restSec: n })) }))} />
                </Row>
                <Row style={{ gap: 8, flexWrap: 'wrap' }}>
                  <Button title="Subir" icon="arrow-up" variant="ghost" small onPress={() => move(i, -1)} />
                  <Button title="Descer" icon="arrow-down" variant="ghost" small onPress={() => move(i, 1)} />
                  {i < tpl.exercises.length - 1 ? <Button title={e.pair ? 'Separar do próximo' : 'Combinar com o próximo'} icon="link" variant={e.pair ? 'light' : 'ghost'} small onPress={() => setEx(e.id, (x) => ({ ...x, pair: !x.pair }))} /> : null}
                  <Button title="Remover" variant="danger" small onPress={() => setTpl((t) => ({ ...t, exercises: t.exercises.filter((x) => x.id !== e.id) }))} />
                </Row>
              </View>
            ) : null}
          </View>
        );
      })}
      <Gap h={16} />
      <Button title="Adicionar exercício" icon="add" variant="outline" onPress={() => setPicker(true)} />
      <Gap h={20} />
      <Sheet visible={picker} onClose={() => setPicker(false)}>
        <Txt size={20} weight="semibold">Adicionar exercício</Txt>
        <Gap />
        <ExerciseLibrary onAdd={e => {
          const exercise = toPlanExercise(e);
          setTpl(t => ({ ...t, exercises: [...t.exercises, exercise] }));
          setPicker(false);
        }} />
        <Button title="Fechar" variant="outline" onPress={() => setPicker(false)} />
      </Sheet>
    </Screen>
  );
}
