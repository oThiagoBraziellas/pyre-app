import { ContextDay } from '@/ui/ContextDay';
import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { newId } from '@/state/db';
import type { Routine } from '@/state/models';
import { applyWithUndo, useList, useStore, putWithUndo } from '@/state/store';
import { addDays, longDate, WEEK_SHORT, weekdayOf } from '@/state/time';
import { isDue, taskGroups } from '@/engines';
import { constancia } from '@/engines/constancia';
import { Hub, LinkRow } from '@/ui/layout/Hub';
import { Button, Chip, Field, Gap, Icon, IconButton, Muted, Row, Section, Sheet, Txt } from '@/ui/components';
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
  const [when, setWhen] = useState<string>();
  const [edit, setEdit] = useState<Routine>();
  // Dias nos últimos 7 em vez de sequência: um dia perdido não apaga o resto.
  const habitNote = (done: string[]) => {
    if (tracking?.enabled) { const d = constancia(done, date, tracking.pauses).days; return `${d} ${d === 1 ? 'dia' : 'dias'} em sequência`; }
    const n = done.filter(d => d <= date && d > addDays(date, -7)).length;
    return `${n} de 7 dias`;
  };
  function add() {
    if (!title.trim()) return;
    putWithUndo('routines', { id: newId(), title: title.trim(), kind: habit ? 'habit' : 'task', created: date, done: [], ...(!habit && when ? { due: when } : {}) }, habit ? 'Hábito criado.' : 'Tarefa criada.');
    setTitle(''); setWhen(undefined);
  }
  const dates = (value: string | undefined, onChange: (d?: string) => void) => <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} accessibilityLabel="Prazo">
    <Chip label="Sem data" active={!value} onPress={() => onChange(undefined)} />
    {value && (value < date || value > addDays(date, 13)) ? <Chip label={value.slice(5).split('-').reverse().join('/')} active onPress={() => {}} /> : null}
    {Array.from({ length: 14 }, (_, i) => addDays(date, i)).map((d, i) => <Chip key={d} label={i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : `${WEEK_SHORT[weekdayOf(d)]} ${Number(d.slice(8))}`} active={value === d} onPress={() => onChange(d)} />)}
  </ScrollView>;
  const mine = routines.filter(r => (r.kind === 'habit') === habit);
  const groups: [string, Routine[]][] = habit ? [['', mine]] : taskGroups(mine, date);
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
    {!habit && title.trim() ? <View style={{ marginTop: 12 }}>{dates(when, setWhen)}</View> : null}
    <Gap />
    {!mine.length && <Muted>{habit ? 'Marque cada dia em que praticar.' : 'Adicione o que precisa fazer. O prazo é opcional.'}</Muted>}
    {groups.map(([name, list]) => <View key={name}>{name && !(groups.length === 1 && name === 'Sem data') ? <Section title={name} /> : null}{list.map(r => {
      const checked = habit ? r.done.includes(date) : !!r.done.length;
      return <Row key={r.id} style={{ paddingVertical: 8, gap: 8, borderBottomWidth: 1, borderColor: colors.border }}>
        <Pressable accessibilityRole="checkbox" aria-checked={checked} aria-disabled={r.paused} disabled={r.paused}
          style={{ flex: 1, flexDirection: 'row', gap: 12, minHeight: 48, alignItems: 'center' }}
          onPress={() => putWithUndo('routines', { ...r, done: checked ? (habit ? r.done.filter(d => d !== date) : []) : [...r.done, date] }, checked ? 'Marcação removida.' : 'Conclusão registrada.')}>
          <Icon name={checked ? 'checkmark-circle' : 'ellipse-outline'} color={checked ? colors.text : colors.textDim} />
          <View style={{ flex: 1 }}><Txt style={{ textDecorationLine: checked ? 'line-through' : 'none' }}>{r.title}</Txt>
            {r.due && !checked ? <Muted size={12}>{longDate(r.due)}</Muted> : null}
            {habit && <Muted size={12}>{r.paused ? 'Em pausa' : habitNote(r.done)}</Muted>}
          </View>
        </Pressable>
        {habit && <IconButton label={r.paused ? 'Retomar' : 'Pausar'} name={r.paused ? 'play' : 'pause'} onPress={() => putWithUndo('routines', { ...r, paused: !r.paused }, r.paused ? 'Hábito retomado.' : 'Hábito pausado.')} />}
        <IconButton label={`Editar ${r.title}`} name="ellipsis-horizontal" onPress={() => setEdit(r)} />
      </Row>;
    })}</View>)}
    <Sheet visible={!!edit} onClose={() => setEdit(undefined)}>{edit ? <>
      <Txt size={20} weight="semibold">{edit.kind === 'habit' ? 'Editar hábito' : 'Editar tarefa'}</Txt><Gap />
      <Field label="Nome" value={edit.title} onChangeText={v => setEdit({ ...edit, title: v })} />
      {edit.kind === 'task' ? <><Muted style={{ marginTop: 16, marginBottom: 8 }}>Prazo</Muted>{dates(edit.due, due => setEdit({ ...edit, due }))}</> : null}
      <Gap h={18} />
      <Button title="Salvar" disabled={!edit.title.trim()} onPress={() => { putWithUndo('routines', { ...edit, title: edit.title.trim() }, 'Alteração salva.'); setEdit(undefined); }} />
      <Button title="Excluir" variant="outline" style={{ marginTop: 10 }} onPress={() => { void applyWithUndo([{ c: 'routines', id: edit.id, drop: true }], edit.kind === 'habit' ? 'Hábito excluído.' : 'Tarefa excluída.'); setEdit(undefined); }} />
    </> : null}</Sheet>
  </>} detail={<>
    <Section title="Organizar" />
    {modules?.agenda && <LinkRow title="Agenda" note="Compromissos e horários" icon="calendar-outline" to="/agenda" />}
    {modules?.estudos && <LinkRow title="Estudos e foco" note={due ? due + ' cartões para revisar' : 'Matérias e tempo de foco'} icon="book-outline" to="/estudos" />}
    <LinkRow title="Remarcar o dia" icon="swap-horizontal-outline" to="/replan" />
    <LinkRow title="Minha rotina" icon="time-outline" to="/configuracoes/rotina" />
  </>} />;
}
