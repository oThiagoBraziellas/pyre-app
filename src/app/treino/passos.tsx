import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { passo } from '@/engines';
import { amount, exerciseByKey, LADDERS } from '@/state/catalog';
import { useList } from '@/state/store';
import { Bar, Card, Icon, ListItem, Muted, Row, Screen, TopBar, Txt } from '@/ui/components';
import { ExerciseThumb } from '@/ui/figure';
import { goBack } from '@/ui/nav';
import { colors } from '@/ui/theme';

export default function Passos() {
  const sessions = useList('sessions').filter((s) => s.endedAt);
  const tries = (key: string) => { const name = exerciseByKey(key)!.name; return sessions.map((s) => ({ key, reps: s.sets.filter((x) => x.done && x.name === name).map((x) => x.reps) })).filter((t) => t.reps.length); };
  return <Screen>
    <TopBar scene="flexao" title="Passo a passo" note="Do fácil ao difícil, com o peso do corpo" onBack={() => goBack('/treino')} />
    <Muted size={14} style={{ marginBottom: 12 }}>Três séries no alvo, em dois treinos, liberam o próximo passo.</Muted>
    {LADDERS.map((l) => {
      const { at, ready, best } = passo(l.steps.map(([key, goal]) => ({ key, goal })), l.steps.flatMap(([k]) => tries(k)));
      const now = ready && at < l.steps.length - 1 ? at + 1 : at;
      const [key, goal] = l.steps[now]; const e = exerciseByKey(key)!; const reached = now === at ? best : 0;
      return <Card key={l.id} style={{ marginBottom: 14 }}>
        <Row style={{ gap: 14 }}><ExerciseThumb name={e.name} size={72} />
          <View style={{ flex: 1 }}><Muted size={13} num>{l.title} · passo {now + 1} de {l.steps.length}</Muted><Txt size={20} weight="semibold">{e.name}</Txt>
            <Muted size={14} num>{ready && now > at ? 'Liberado. ' : ''}Alvo: 3 × {amount(e.name, goal, true)}{reached ? ` · seu melhor: ${amount(e.name, reached, true)}` : ''}</Muted></View></Row>
        <View style={{ marginVertical: 12 }}><Bar value={(now + Math.min(1, reached / goal) * 0.99) / l.steps.length} height={8} /></View>
        {l.steps.map(([k, g], i) => { const x = exerciseByKey(k)!; return <ListItem key={k} title={x.name} subtitle={`3 × ${amount(x.name, g, true)}`} onPress={() => router.push(`/treino/exercicio/${k}`)}
          left={<Icon name={i < now ? 'checkmark-circle' : i === now ? 'radio-button-on' : 'ellipse-outline'} color={i === now ? colors.accentSoft : i < now ? colors.text : colors.textDim} />} />; })}
      </Card>;
    })}
  </Screen>;
}
