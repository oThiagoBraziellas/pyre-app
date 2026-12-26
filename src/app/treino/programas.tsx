import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { amount, exerciseByKey, PROGRAMS, type Program } from '@/state/catalog';
import { adoptProgram } from '@/state/plan';
import { useList, useStore } from '@/state/store';
import { Button, Card, Chip, Gap, Icon, Muted, Row, Screen, Sheet, TopBar, Txt } from '@/ui/components';
import { ExerciseThumb, MoveThumb } from '@/ui/figure';
import { goBack } from '@/ui/nav';
import { colors } from '@/ui/theme';

export default function Programas() {
  const [place, setPlace] = useState<'todos' | 'academia' | 'casa'>('todos');
  const [open, setOpen] = useState<Program | null>(null);
  const days = useStore((s) => s.data.profile.me?.trainingDays.length ?? 0);
  const toast = useStore((s) => s.showToast);
  const current = useList('templates').length;
  return (
    <Screen>
      <TopBar scene="desenvolvimento" title="Programas" note="Fichas prontas para usar e editar" onBack={() => goBack('/treino')} />
      <Row style={{ gap: 8, marginBottom: 14 }}>{([['todos', 'Todos'], ['academia', 'Academia'], ['casa', 'Em casa']] as const).map(([k, l]) => <Chip key={k} label={l} active={place === k} onPress={() => setPlace(k)} />)}</Row>
      {PROGRAMS.filter((p) => place === 'todos' || p.place === place).map((p) => (
        <Card key={p.id} style={{ marginBottom: 12, paddingVertical: 10 }} onPress={() => setOpen(p)}><Row style={{ gap: 14 }}>
          <MoveThumb move={exerciseByKey(p.sheets[0][1][0][0])!.key} size={76} />
          <View style={{ flex: 1 }}><Txt size={17} weight="semibold">{p.title}</Txt><Muted size={14}>{p.note}</Muted><Muted size={13} num style={{ marginTop: 4 }}>{p.days} dias por semana · {p.sheets.length} {p.sheets.length === 1 ? 'ficha' : 'fichas'}</Muted></View>
          <Icon name="chevron-forward" size={18} color={colors.textDim} />
        </Row></Card>
      ))}
      <Sheet visible={!!open} onClose={() => setOpen(null)}>
        {open ? <>
          <Txt size={20} weight="semibold">{open.title}</Txt><Muted num>{open.note}. {open.days} dias por semana{days && days !== open.days ? `; você marcou ${days}` : ''}.</Muted>
          <ScrollView style={{ flexShrink: 1, marginVertical: 12 }}>
            {open.sheets.map(([title, list]) => <View key={title} style={{ marginBottom: 14 }}>
              <Txt size={17} weight="semibold" style={{ marginBottom: 6 }}>{title}</Txt>
              {list.map(([k, n]) => { const e = exerciseByKey(k)!; return <Row key={k} style={{ gap: 12, minHeight: 58 }}><ExerciseThumb name={e.name} size={50} /><Txt style={{ flex: 1 }}>{e.name}</Txt><Muted num>{n} × {amount(e.name, e.reps, true)}</Muted></Row>; })}
            </View>)}
          </ScrollView>
          {current ? <Muted size={14}>Suas {current} fichas atuais saem da rotação. O histórico continua.</Muted> : null}
          <Gap />
          <Button title="Usar este programa" onPress={() => { const undo = adoptProgram(open); setOpen(null); toast(`${open.title} é o seu programa agora.`, undo); router.replace('/treino'); }} />
        </> : null}
      </Sheet>
    </Screen>
  );
}
