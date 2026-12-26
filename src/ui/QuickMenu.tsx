import React, { useState } from 'react';
import { router } from 'expo-router';
import { templateForDay } from '@/state/plan';
import { putWithUndo, useStore } from '@/state/store';
import { todayISO } from '@/state/time';
import { Card, Gap, Icon, IconButton, Press, Row, Sheet, Txt, type IconName } from './components';
import { PyreFace } from './mascot';
import { colors } from './theme';

/** Botão de mais: o que se registra várias vezes ao dia, a dois toques de qualquer aba. `plain` é o ícone do topo, que não cobre nada. */
export function QuickMenu({ plain }: { plain?: boolean }) {
  const [open, setOpen] = useState(false);
  const profile = useStore((s) => s.data.profile.me);
  const on = useStore((s) => s.data.settings.main?.modules);
  const supplements = useStore((s) => s.data.supplements);
  if (!profile || !on) return null;
  const date = todayISO();
  const water = () => { const ml = useStore.getState().data.water[date]?.ml ?? 0; putWithUndo('water', { id: date, date, ml: ml + 250 }, '+250 ml de água.'); };
  const pending = Object.values(supplements).filter((x) => !x.done.includes(date));
  const train = () => { const t = templateForDay(date, profile).template; router.push(t ? `/treino/sessao/${t.id}` : '/treino/programas'); };
  const items: [IconName, string, () => void, boolean][] = [
    ['camera', 'Publicar', () => router.push('/publicar' as never), true],
    ['barbell', 'Treinar', train, on.treino], ['navigate', 'Correr', () => router.push('/corrida'), on.treino],
    ['restaurant', 'Anotar comida', () => router.push('/dieta/registrar'), on.dieta], ['barcode', 'Código de barras', () => router.push('/dieta/codigo'), on.dieta],
    ['water', '+250 ml de água', water, on.dieta], ['medkit', pending[0] ? `Tomei ${pending[0].name}` : 'Suplementos', () => pending[0] ? putWithUndo('supplements', { ...pending[0], done: [...pending[0].done, date] }, `${pending[0].name} tomado.`) : router.push('/dieta'), on.dieta],
    ['scale', 'Registrar peso', () => router.push('/progresso'), true], ['moon', 'Anotar sono', () => router.push('/sono'), on.sono],
  ];
  return <>
    {plain ? <IconButton name="add-circle" label="Menu rápido" size={27} dot={false} onPress={() => setOpen(true)} /> : <Press accessibilityRole="button" accessibilityLabel="Menu rápido" onPress={() => setOpen(true)}
      style={{ width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.text }}><Icon name="add" size={28} color={colors.onLight} /></Press>}
    <Sheet visible={open} onClose={() => setOpen(false)}>
      <Row style={{ gap: 12 }}><PyreFace size={56} mood="escuta" /><Txt size={19} weight="semibold">O que vai ser?</Txt></Row><Gap h={16} />
      <Row style={{ flexWrap: 'wrap', gap: 10 }}>{items.filter((i) => i[3]).map(([icon, title, run]) => (
        <Press key={title} accessibilityRole="button" onPress={() => { setOpen(false); run(); }} box={{ flexGrow: 1, flexBasis: '45%' }}><Card style={{ backgroundColor: colors.surface3, paddingVertical: 14 }}><Row style={{ gap: 10 }}><Icon name={icon} size={20} /><Txt weight="semibold" style={{ flex: 1 }}>{title}</Txt></Row></Card></Press>
      ))}</Row>
    </Sheet>
  </>;
}
