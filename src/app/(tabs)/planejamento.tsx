import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { newId } from '@/state/db';
import { useList, useStore, putWithUndo } from '@/state/store';
import { constancia } from '@/engines/constancia';
import { isDue } from '@/engines';
import { Hub, LinkRow } from '@/ui/layout/Hub';
import { Button, Chip, Field, Gap, Icon, IconButton, Muted, Row, Txt } from '@/ui/components';
import { useNow } from '@/ui/hooks';
import { colors } from '@/ui/theme';

export default function Planejamento() {
  const { date } = useNow();
  const modules = useStore(s => s.data.settings.main?.modules);
  const tracking = useStore(s => s.data.settings.main?.constancia);
  const routines = useList('routines');
  const due = useList('cards').filter(c => isDue(c.sm2, Date.now())).length;
  const [habit, setHabit] = useState(false);
  const [title, setTitle] = useState('');
  function add() {
    if (!title.trim()) return;
    putWithUndo('routines', { id: newId(), title: title.trim(), kind: habit ? 'habit' : 'task', created: date, done: [] }, habit ? 'Hábito criado.' : 'Tarefa criada.');
    setTitle('');
  }
  return <Hub title="Planejamento" main={<>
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
      const days = habit && tracking?.enabled ? constancia(r.done, date, tracking.pauses).days : 0;
      return <Row key={r.id} style={{ paddingVertical: 8, gap: 8, borderBottomWidth: 1, borderColor: colors.border }}>
        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked, disabled: r.paused }} disabled={r.paused}
          style={{ flex: 1, flexDirection: 'row', gap: 12, minHeight: 48, alignItems: 'center' }}
          onPress={() => putWithUndo('routines', { ...r, done: checked ? (habit ? r.done.filter(d => d !== date) : []) : [...r.done, date] }, checked ? 'Marcação removida.' : 'Conclusão registrada.')}>
          <Icon name={checked ? 'checkmark-circle' : 'ellipse-outline'} color={checked ? colors.text : colors.textMuted} />
          <View style={{ flex: 1 }}><Txt style={{ textDecorationLine: checked ? 'line-through' : 'none' }}>{r.title}</Txt>
            {habit && (r.paused || tracking?.enabled) && <Muted size={12}>{r.paused ? 'Em pausa' : days + (days === 1 ? ' dia em sequência' : ' dias em sequência')}</Muted>}
          </View>
        </Pressable>
        {habit && <IconButton label={r.paused ? 'Retomar' : 'Pausar'} name={r.paused ? 'play' : 'pause'} onPress={() => putWithUndo('routines', { ...r, paused: !r.paused }, r.paused ? 'Hábito retomado.' : 'Hábito pausado.')} />}
      </Row>;
    })}
  </>} detail={<>
    {modules?.agenda && <LinkRow title="Agenda" note="Compromissos e horários" icon="calendar-outline" to="/agenda" />}
    {modules?.estudos && <LinkRow title="Estudos e foco" note={due ? due + ' cartões para revisar' : 'Disciplinas e Pomodoro'} icon="book-outline" to="/estudos" />}
    <LinkRow title="Replanejar o dia" icon="swap-horizontal-outline" to="/replan" />
    <LinkRow title="Preferências de rotina" icon="time-outline" to="/perfil" />
  </>} />;
}
