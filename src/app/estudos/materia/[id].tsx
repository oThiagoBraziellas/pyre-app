import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useNow } from '@/ui/hooks';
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
  const {ms} = useNow();
  const due = cards.filter(c => isDue(c, ms)).length;
  const remove = useStore((s) => s.remove);
  const put = useStore((s) => s.put);
  const toast = useStore((s) => s.showToast);
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [edit, setEdit] = useState<string | null>(null);
  const clear = () => { setFront(''); setBack(''); setEdit(null); };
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
      {due > 0 && <Button style={{marginTop:16}} title={due === 1 ? 'Revisar 1 cartão' : `Revisar ${due} cartões`}
        onPress={() => router.push({pathname:'/estudos/revisao',params:{subject:id}})} />}
      <Section title={edit ? 'Editar cartão' : 'Novo cartão'} right={edit ? <Button title="Cancelar" variant="ghost" small onPress={clear} /> : undefined} />
      <Field value={front} onChangeText={setFront} placeholder="Pergunta" />
      <Gap h={8} />
      <Field value={back} onChangeText={setBack} placeholder="Resposta" multiline />
      <Gap h={10} />
      <Button title={edit ? 'Salvar cartão' : 'Adicionar cartão'} disabled={!front.trim() || !back.trim()} onPress={() => {
        const old = cards.find((c) => c.id === edit);
        putWithUndo('cards', { id: old?.id ?? `card-${Date.now().toString(36)}`, subjectId: id, front: front.trim(), back: back.trim(), memory: old ? memoryOf(old) : newMemory(Date.now()) }, old ? 'Cartão atualizado.' : 'Cartão criado.');
        clear();
      }} />
      <Section title={cards.length === 1 ? '1 cartão' : `${cards.length} cartões`} />
      {[...cards].sort((a, b) => memoryOf(b).lapses - memoryOf(a).lapses).map((c) => (
        <View key={c.id} style={{ paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.border }}>
          <Row style={{ gap: 8 }}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Editar cartão ${c.front}`} style={{ flex: 1, minHeight: 44, justifyContent: 'center' }} onPress={() => { setEdit(c.id); setFront(c.front); setBack(c.back); }}><Txt weight="semibold">{c.front}</Txt></Pressable>
            <IconButton name="close" label="Excluir cartão" onPress={() => { if (edit === c.id) clear(); remove('cards', c.id); toast('Cartão excluído.', () => put('cards', c)); }} />
          </Row>
          <Muted size={13} num>{isDue(c, Date.now()) ? 'Para revisar agora' : `Volta em ${waitLabel(memoryOf(c).due - Date.now())}`}{memoryOf(c).lapses ? ` · esqueceu ${memoryOf(c).lapses}×` : ''}</Muted>
        </View>
      ))}
    </Screen>
  );
}
