import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { isDue } from '@/engines';
import { putWithUndo, useList, useStore } from '@/state/store';
import { mmss, todayISO } from '@/state/time';
import { Bar, Button, Card, Chip, Field, Gap, Muted, Row, Screen, Section, Sheet, TopBar, Txt } from '@/ui/components';
import { setBlockStatus } from '@/ui/hooks';
import { goBack } from '@/ui/nav';
import { colors } from '@/ui/theme';

const PRESETS = [[25, 5], [50, 10]] as const;

export default function Estudos() {
  const subjects = useList('subjects').sort((a, b) => b.weight - a.weight);
  const cards = useList('cards');
  const sessions = useList('study_sessions');
  const put = useStore((s) => s.put);
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [preset, setPreset] = useState(0);
  const [timer, setTimer] = useState<{ left: number; running: boolean; phase: 'foco' | 'pausa'; startedAt: number } | null>(null);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [weight, setWeight] = useState(3);
  const due = cards.filter((c) => isDue(c.sm2, Date.now())).length;
  const active = subjects.find((s) => s.id === subjectId) ?? subjects[0];
  const [focus, pause] = PRESETS[preset];

  useEffect(() => {
    if (!timer?.running) return;
    const t = setInterval(() => setTimer((x) => {
      if (!x || !x.running) return x;
      if (x.left > 1) return { ...x, left: x.left - 1 };
      if (x.phase === 'foco') { logMinutes(focus); return { ...x, phase: 'pausa', left: pause * 60 }; }
      return null;
    }), 1000);
    return () => clearInterval(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timer?.running]);

  const logMinutes = (min: number) => {
    if (!active || min <= 0) return;
    const date = todayISO();
    put('study_sessions', { id: `st-${Date.now().toString(36)}`, subjectId: active.id, date, minutes: min });
    const total = sessions.filter((s) => s.subjectId === active.id).reduce((a, s) => a + s.minutes, 0) + min;
    put('subjects', { ...active, progress: Math.min(100, Math.round((total / (active.weight * 300)) * 100)) });
  };
  const conclude = () => {
    if (timer?.phase === 'foco') logMinutes(Math.round((focus * 60 - timer.left) / 60));
    setTimer(null);
    const plan = useStore.getState().data.blocks[todayISO()];
    if (plan?.blocks.some((b) => b.id === 'study-main')) setBlockStatus(todayISO(), 'study-main', 'feito', 'Estudo concluído.');
  };

  return (
    <Screen>
      <TopBar title="Estudos" onBack={() => goBack('/planejamento')} right={<Button title="Matéria" icon="add" variant="outline" small onPress={() => setAdding(true)} />} />
      <Card style={{ alignItems: 'center' }}>
        <Row style={{ alignSelf: 'stretch', gap: 12 }}>
          <Muted style={{ flex: 1 }} numberOfLines={1}>{active ? active.name : 'Nenhuma matéria'}</Muted>
          <Chip label={`${focus} / ${pause} min`} onPress={timer ? undefined : () => setPreset((preset + 1) % PRESETS.length)} />
        </Row>
        <Txt size={76} weight="medium" num style={{ lineHeight: 90, marginVertical: 12 }}>{mmss(timer ? timer.left : focus * 60)}</Txt>
        {timer?.phase === 'pausa' ? <Muted>Pausa</Muted> : null}
        <Row style={{ gap: 12, marginTop: 6 }}>
          {!timer ? <Button title="Iniciar" small flex onPress={() => setTimer({ left: focus * 60, running: true, phase: 'foco', startedAt: Date.now() })} disabled={!active} />
            : <Button title={timer.running ? 'Pausar' : 'Retomar'} small flex onPress={() => setTimer({ ...timer, running: !timer.running })} />}
          <Button title="Concluir" variant="outline" small flex onPress={conclude} disabled={!timer} />
        </Row>
      </Card>
      <Row style={{ gap: 12, paddingVertical: 16, borderBottomWidth: 1, borderColor: colors.border }}>
        <Txt weight="medium" style={{ flex: 1 }} num>{due ? `${due} cartões para revisar hoje` : 'Nenhum cartão para revisar'}</Txt>
        {due ? <Button title="Revisar" small onPress={() => router.push('/estudos/revisao')} /> : null}
      </Row>
      {subjects.length > 0 && <Section title="Matérias" />}
      {subjects.map((s) => (
        <View key={s.id} style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.border }}>
          <Row style={{ gap: 12 }}>
            <Pressable style={{ flex: 1 }} onPress={() => setSubjectId(s.id)} accessibilityRole="radio" accessibilityState={{ selected: active?.id === s.id }}>
              <Txt weight={active?.id === s.id ? 'semibold' : 'medium'} color={active?.id === s.id ? colors.text : colors.textMuted}>{s.name}</Txt>
              <Muted size={13} num>Peso {s.weight} · {s.progress}% · {sessions.filter((x) => x.subjectId === s.id).reduce((a, x) => a + x.minutes, 0)} min</Muted>
            </Pressable>
            <Button title="Cartões" variant="ghost" small onPress={() => router.push(`/estudos/materia/${s.id}`)} />
          </Row>
          <Gap h={10} /><Bar value={s.progress / 100} />
        </View>
      ))}
      <Sheet visible={adding} onClose={() => setAdding(false)}>
        <Txt size={20} weight="semibold">Nova matéria</Txt>
        <Gap />
        <Field value={name} onChangeText={setName} placeholder="Nome da matéria" autoFocus />
        <Gap />
        <Muted>Peso (1 a 5): define a prioridade no plano</Muted>
        <Row style={{ gap: 8, marginTop: 8 }}>{[1, 2, 3, 4, 5].map((w) => <Chip key={w} label={String(w)} active={weight === w} onPress={() => setWeight(w)} />)}</Row>
        <Gap h={16} />
        <Button title="Criar" disabled={!name.trim()} onPress={() => {
          const id = `sub-${Date.now().toString(36)}`;
          putWithUndo('subjects', { id, name: name.trim(), weight, progress: 0 }, 'Matéria criada.');
          setName(''); setAdding(false); setSubjectId(id);
        }} />
      </Sheet>
    </Screen>
  );
}
