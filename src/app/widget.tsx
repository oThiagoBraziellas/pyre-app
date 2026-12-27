import React from 'react';
import { router } from 'expo-router';
import { widgetPreview } from '@/engines/activityContext';
import { useStore } from '@/state/store';
import { ActivityContextCard } from '@/ui/ActivityContextCard';
import { Button, Gap, Muted, Screen, TopBar, Txt } from '@/ui/components';
import { useDayPlan, useNow } from '@/ui/hooks';
import { goBack } from '@/ui/nav';

/** O que o widget mostra agora. O link que o alimenta fica em Conexões. */
export default function Widget() {
  const now = useNow();
  const plan = useDayPlan(now.date);
  const strength = useStore((s) => s.data.profile.me?.trainingType === 'musculacao');
  const { block, activity } = widgetPreview(plan?.blocks ?? [], now.min, undefined, strength);
  return <Screen>
    <TopBar title="Prévia do widget" onBack={() => goBack('/conexoes')} />
    {block || activity ? <ActivityContextCard block={block} activity={activity} now={now} /> : <>
      <Txt size={20} weight="semibold">Nada nas próximas 2 horas</Txt><Gap />
      <Button title="Abrir agenda" variant="outline" small onPress={() => router.push('/agenda')} /></>}
    <Muted size={13} style={{ marginTop: 14 }}>O widget mostra a atividade de agora ou a próxima em até 2 horas.</Muted>
  </Screen>;
}
