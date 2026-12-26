import React from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Block } from '@/engines/types';
import { Timeline } from '@/ui/Timeline';
import { Button, Muted, Txt, Wordmark } from '@/ui/components';
import { colors } from '@/ui/theme';

const block = (id: string, start: number, durationMin: number, title: string, status: Block['status'] = 'pendente') =>
  ({ id, kind: 'treino', start, durationMin, title, status, fixed: false }) as Block;
// Dia de exemplo: mostra o produto em vez de descrevê-lo.
const EXAMPLE = [
  block('a', 750, 30, 'Almoço', 'feito'),
  block('b', 1140, 50, 'Treino de costas'),
  block('c', 1230, 30, 'Jantar'),
  block('d', 1275, 50, 'Estudo'),
];

export default function Welcome() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 24, paddingTop: 28 }}>
        <Wordmark />
        <View style={{ flex: 1, justifyContent: 'center', paddingVertical: 40 }}>
          <Txt size={44} weight="bold" accessibilityRole="header">{'Treine.\nO resto do dia se encaixa.'}</Txt>
          <Muted size={16} style={{ marginTop: 12, marginBottom: 40 }}>Treino e corrida no centro. Comida, sono e estudo em registros de segundos.</Muted>
          <View pointerEvents="none" accessible accessibilityLabel="Exemplo de um dia no PYRE" importantForAccessibility="no-hide-descendants">
            <Timeline blocks={EXAMPLE} nowMin={1150} currentId="b" isNow onOpen={() => {}} />
          </View>
        </View>
        <View style={{ gap: 8 }}>
          <Button title="Começar" onPress={() => router.push('/onboarding')} />
          <Button title="Já tenho conta" variant="ghost" onPress={() => router.push({ pathname: '/login', params: { mode: 'login' } })} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
