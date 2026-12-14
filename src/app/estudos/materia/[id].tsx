import React, { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { goBack } from '@/ui/nav';
import { isDue, newCard } from '@/engines';
import { putWithUndo, useList, useStore } from '@/state/store';
import { Button, Card, Field, Gap, IconButton, Label, Muted, Row, Screen, TopBar, Txt } from '@/ui/components';
import { colors } from '@/ui/theme';

// Detalhe da matéria: criar, editar e excluir cartões SM-2.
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
      <TopBar title={subject.name} onBack={() => goBack('/estudos')} right={
        <IconButton name="trash-outline" label="Excluir matéria" color={colors.accent} onPress={() => {
          remove('subjects', subject.id); cards.forEach((c) => remove('cards', c.id));
          toast('Matéria excluída.', () => { put('subjects', subject); cards.forEach((c) => put('cards', c)); });
          goBack('/estudos');
        }} />
      } />
      <Label>Novo cartão</Label>
      <Gap h={8} />
      <Field value={front} onChangeText={setFront} placeholder="Pergunta" />
      <Gap h={8} />
      <Field value={back} onChangeText={setBack} placeholder="Resposta" multiline />
      <Gap h={10} />
      <Button title="Adicionar cartão" disabled={!front.trim() || !back.trim()} onPress={() => {
        const cid = `card-${Date.now().toString(36)}`;
        putWithUndo('cards', { id: cid, subjectId: id, front: front.trim(), back: back.trim(), sm2: newCard(cid, Date.now()) }, 'Cartão criado.');
        setFront(''); setBack('');
      }} />
      <Gap h={22} />
      <Label>{`${cards.length} cartões`}</Label>
      <Gap h={8} />
      {cards.map((c) => (
        <Card key={c.id} style={{ marginBottom: 8 }}>
          <Row style={{ gap: 8 }}>
            <Txt weight="semibold" style={{ flex: 1 }}>{c.front}</Txt>
            <IconButton name="close" label="Excluir cartão" onPress={() => { remove('cards', c.id); toast('Cartão excluído.', () => put('cards', c)); }} />
          </Row>
          <Muted size={13} num>{isDue(c.sm2, Date.now()) ? 'Revisão hoje' : `Próxima em ${new Date(c.sm2.dueAt).toLocaleDateString('pt-BR')}`} · intervalo {c.sm2.intervalDays}d · facilidade {c.sm2.ease.toFixed(2)}</Muted>
        </Card>
      ))}
    </Screen>
  );
}
