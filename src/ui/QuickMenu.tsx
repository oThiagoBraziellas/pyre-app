import React, { useState } from 'react';
import { ScrollView } from 'react-native';
import { router } from 'expo-router';
import { templateForDay } from '@/state/plan';
import { putWithUndo, useStore } from '@/state/store';
import { todayISO } from '@/state/time';
import { Gap, Icon, IconButton, ListItem, Sheet, Txt, type IconName } from './components';
import { useSocial } from './social/state';
import { colors } from './theme';

/** O que se registra várias vezes ao dia, a dois toques de qualquer área. */
export function QuickMenu() {
  const [open, setOpen] = useState(false);
  const profile = useStore((s) => s.data.profile.me);
  const on = useStore((s) => s.data.settings.main?.modules);
  const supplements = useStore((s) => s.data.supplements);
  const inside = useSocial((s) => s.status === 'dentro');
  if (!profile || !on) return null;
  const date = todayISO();
  const water = () => { const ml = useStore.getState().data.water[date]?.ml ?? 0; putWithUndo('water', { id: date, date, ml: ml + 250 }, '+250 ml de água.'); };
  const pending = Object.values(supplements).find((x) => !x.done.includes(date));
  const train = () => { const t = templateForDay(date, profile).template; router.push(t ? `/treino/sessao/${t.id}` : '/treino/programas'); };
  const items: [IconName, string, () => void, unknown][] = [
    ['barbell-outline', 'Começar treino', train, on.treino], ['navigate-outline', 'Começar corrida', () => router.push('/corrida'), on.treino],
    ['restaurant-outline', 'Anotar refeição', () => router.push('/dieta/registrar'), on.dieta], ['water-outline', 'Somar 250 ml de água', water, on.dieta],
    ['medkit-outline', `Tomei ${pending?.name}`, () => pending && putWithUndo('supplements', { ...pending, done: [...pending.done, date] }, `${pending.name} anotado.`), on.dieta && pending],
    ['book-outline', 'Começar foco', () => router.push('/estudos'), on.estudos], ['moon-outline', 'Anotar sono', () => router.push('/sono'), on.sono],
    ['scale-outline', 'Anotar peso', () => router.push('/progresso'), on.treino || on.dieta],
    ['checkbox-outline', 'Nova tarefa', () => router.push('/planejamento'), true], ['calendar-outline', 'Novo compromisso', () => router.push('/agenda'), on.agenda],
    ['camera-outline', 'Publicar', () => router.push('/publicar' as never), inside],
  ];
  return <>
    <IconButton name="add-circle" label="Registrar" size={27} onPress={() => setOpen(true)} />
    <Sheet visible={open} onClose={() => setOpen(false)}>
      <Txt size={22} weight="semibold" accessibilityRole="header">Registrar</Txt><Gap h={6} />
      <ScrollView style={{ flexShrink: 1 }}>{items.filter((i) => i[3]).map(([icon, title, run]) => <ListItem key={title} left={<Icon name={icon} color={colors.textMuted} />} title={title} onPress={() => { setOpen(false); run(); }} />)}</ScrollView>
    </Sheet>
  </>;
}
