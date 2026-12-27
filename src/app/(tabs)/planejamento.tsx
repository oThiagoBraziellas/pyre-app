import { ContextDay } from '@/ui/ContextDay';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { newId } from '@/state/db';
import { useList, useStore, putWithUndo } from '@/state/store';
import { addDays } from '@/state/time';
import { isDue } from '@/engines';
import { constancia } from '@/engines/constancia';
import { Hub, LinkRow } from '@/ui/layout/Hub';
import { Button, Chip, Field, Gap, Icon, IconButton, Muted, Row, Section, Txt } from '@/ui/components';
import { useNow } from '@/ui/hooks';
import { colors } from '@/ui/theme';

export default function Planejamento() {
  const { date } = useNow();
  const modules = useStore(s => s.data.settings.main?.modules);
  const tracking = useStore(s => s.data.settings.main?.constancia);
  const routines = useList('routines');
  const due = useList('cards').filter(c => isDue(c, Date.now())).length;
  const [habit, setHabit] = useState(false);
  const [title, setTitle] = useState('');
  // Dias nos últimos 7 em vez de sequência: um dia perdido não apaga o resto.
  const habitNote = (done: string[]) => {
    if (tracking?.enabled) { const d = constancia(done, date, tracking.pauses).days; return `${d} ${d === 1 ? 'dia' : 'dias'} em sequência`; }
    const n = done.filter(d => d <= date && d > addDays(date, -7)).length;
    return `${n} de 7 dias`;
  };
  function add() {
    if (!title.trim()) return;
    putWithUndo('routines', { id: newId(), title: title.trim(), kind: habit ? 'habit' : 'task', created: date, done: [] }, habit ? 'Hábito criado.' : 'Tarefa criada.');
    setTitle('');
  }
  return <Hub title="Tarefas e hábitos" main={<>
    <ContextDay />
    <Row style={{ gap: 8 }}>
      <Chip label="Tarefas" active={!habit} onPress={() => setHabit(false)} />
      <Chip label="Hábitos diários" active={habit} onPress={() => setHabit(true)} />
    </Row>
    <Gap h={18} />
    <Row style={{ gap: 8 }}>
      <View style={{ flex: 1 }}><Field value={title} onChangeText={setTitle} placeholder={habit ? 'Novo hábito' : 'Nova tarefa'} /></View>
      <Button title="Adicionar" small disabled={!title.trim()} onPress={add} />
    </Row>
    <Gap />
    {!routines.some(r => (r.kind === 'habit') === habit) && <Muted>{habit ? 'Marque cada dia em que praticar.' : 'Adicione o que precisa fazer hoje.'}</Muted>}
    {routines.filter(r => (r.kind === 'habit') === habit).map(r => {
      const checked = habit ? r.done.includes(date) : !!r.done.length;
      return <Row key={r.id} style={{ paddingVertical: 8, gap: 8, borderBottomWidth: 1, borderColor: colors.border }}>
        <Pressable accessibilityRole="checkbox" aria-checked={checked} aria-disabled={r.paused} disabled={r.paused}
          style={{ flex: 1, flexDirection: 'row', gap: 12, minHeight: 48, alignItems: 'center' }}
          onPress={() => putWithUndo('routines', { ...r, done: checked ? (habit ? r.done.filter(d => d !== date) : []) : [...r.done, date] }, checked ? 'Marcação removida.' : 'Conclusão registrada.')}>
          <Icon name={checked ? 'checkmark-circle' : 'ellipse-outline'} color={checked ? colors.text : colors.textDim} />
          <View style={{ flex: 1 }}><Txt style={{ textDecorationLine: checked ? 'line-through' : 'none' }}>{r.title}</Txt>
            {habit && <Muted size={12}>{r.paused ? 'Em pausa' : habitNote(r.done)}</Muted>}
          </View>
        </Pressable>
        {habit && <IconButton label={r.paused ? 'Retomar' : 'Pausar'} name={r.paused ? 'play' : 'pause'} onPress={() => putWithUndo('routines', { ...r, paused: !r.paused }, r.paused ? 'Hábito retomado.' : 'Hábito pausado.')} />}
      </Row>;
    })}
  </>} detail={<>
    <Section title="Organizar" />
    {modules?.agenda && <LinkRow title="Agenda" note="Compromissos e horários" icon="calendar-outline" to="/agenda" />}
    {modules?.estudos && <LinkRow title="Estudos e foco" note={due ? due + ' cartões para revisar' : 'Matérias e tempo de foco'} icon="book-outline" to="/estudos" />}
    <LinkRow title="Remarcar o dia" icon="swap-horizontal-outline" to="/replan" />
    <LinkRow title="Minha rotina" icon="time-outline" to="/configuracoes/rotina" />
  </>} />;
}
