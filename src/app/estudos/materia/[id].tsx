import React, { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { goBack } from '@/ui/nav';
import { isDue, memoryOf, newMemory, waitLabel } from '@/engines';
import { putWithUndo, useList, useStore } from '@/state/store';
import { Button, Field, Gap, IconButton, Section, Muted, Row, Screen, TopBar, Txt } from '@/ui/components';
import { colors } from '@/ui/theme';

// Detalhe da matéria: criar, editar e excluir cartões.
export default function Materia() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const subject = useStore((s) => s.data.subjects[id]);
  const cards = useList('cards').filter((c) => c.subjectId === id);
  const remove = useStore((s) => s.remove);
  const put = useStore((s) => s.put);
  const toast = useStore((s) => s.showToast);
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  if (!subject) return <Screen><TopBar onBack={() => goBack('/estudos')} /><Muted>Matéria não encontrada.</Muted></Screen>;
  return (
    <Screen>
      <TopBar scene="ler" title={subject.name} onBack={() => goBack('/estudos')} right={
        <IconButton name="trash-outline" label="Excluir matéria" onPress={() => {
          remove('subjects', subject.id); cards.forEach((c) => remove('cards', c.id));
          toast('Matéria excluída.', () => { put('subjects', subject); cards.forEach((c) => put('cards', c)); });
          goBack('/estudos');
        }} />
      } />
      <Section title="Novo cartão" />
      <Field value={front} onChangeText={setFront} placeholder="Pergunta" />
      <Gap h={8} />
      <Field value={back} onChangeText={setBack} placeholder="Resposta" multiline />
      <Gap h={10} />
      <Button title="Adicionar cartão" disabled={!front.trim() || !back.trim()} onPress={() => {
        const cid = `card-${Date.now().toString(36)}`;
        putWithUndo('cards', { id: cid, subjectId: id, front: front.trim(), back: back.trim(), memory: newMemory(Date.now()) }, 'Cartão criado.');
        setFront(''); setBack('');
      }} />
      <Section title={cards.length === 1 ? '1 cartão' : `${cards.length} cartões`} />
      {[...cards].sort((a, b) => memoryOf(b).lapses - memoryOf(a).lapses).map((c) => (
        <View key={c.id} style={{ paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.border }}>
          <Row style={{ gap: 8 }}>
            <Txt weight="semibold" style={{ flex: 1 }}>{c.front}</Txt>
            <IconButton name="close" label="Excluir cartão" onPress={() => { remove('cards', c.id); toast('Cartão excluído.', () => put('cards', c)); }} />
          </Row>
          <Muted size={13} num>{isDue(c, Date.now()) ? 'Para revisar agora' : `Volta em ${waitLabel(memoryOf(c).due - Date.now())}`}{memoryOf(c).lapses ? ` · esqueceu ${memoryOf(c).lapses}×` : ''}</Muted>
        </View>
      ))}
    </Screen>
  );
}
