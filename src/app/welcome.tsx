import React from 'react';
import { ScrollView, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Mark, Paper, PaperLine, Tally } from '@/ui/Caneta';
import { Button, Txt, Wordmark } from '@/ui/components';
import { Figure } from '@/ui/figure';
import type { MoveKey } from '@/ui/figure/frames';
import { PyreFace } from '@/ui/mascot';
import { Reveal } from '@/ui/motion';
import { colors } from '@/ui/theme';

/** Desenho recortado em papel, colado na página. */
const Cutout = ({ move, size, tilt, style }: { move: MoveKey; size: number; tilt: number; style: ViewStyle }) => <View style={{ position: 'absolute', ...style }}>
  <Paper tilt={tilt} style={{ padding: 6, borderRadius: 3 }}><Figure move={move} size={size} speed={0.6} color={colors.onLight} /></Paper>
</View>;

export default function Welcome() {
  const { width, height } = useWindowDimensions();
  const w = Math.min(width, 480) - 40;
  const k = Math.min(w / 350, Math.max(0.72, (height - 390) / 420)); // a colagem encolhe em tela baixa
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 20, width: '100%', maxWidth: 480, alignSelf: 'center', justifyContent: 'space-between' }}>
        <View style={{ alignItems: 'center', paddingTop: 4 }}><Wordmark /></View>
        <View aria-hidden style={{ height: 420 * k, marginVertical: 10, alignItems: 'center' }}><View style={{ width: 350, height: 420, transform: [{ scale: k }], transformOrigin: 'top' }}>
          <Reveal from="escala" style={{ position: 'absolute', left: 38, top: 62, width: 268 }}>
            <Paper holes tilt={-4} style={{ paddingBottom: 22 }}>
              <Txt size={13} weight="bold" color={colors.onLight} style={{ letterSpacing: 1 }}>FICHA DE TREINO</Txt>
              <PaperLine label="Seg">supino 4 x 8, 60 kg</PaperLine>
              <PaperLine label="Qua">corrida, 5 km</PaperLine>
              <PaperLine label="Sex">agachamento 4 x 6</PaperLine>
              <PaperLine label="Sono">23:00 às 6:45</PaperLine>
              <View style={{ marginTop: 16 }}><Tally n={18} width={220} size={26} color={colors.accent} delay={900} /></View>
            </Paper>
          </Reveal>
          <Reveal i={4} from="escala"><Cutout move="supino" size={104} tilt={7} style={{ right: 0, top: 0 }} /></Reveal>
          <Reveal i={6} from="escala"><Cutout move="corrida" size={96} tilt={-8} style={{ left: 0, top: 300 }} /></Reveal>
          <Reveal i={8} from="escala"><View style={{ position: 'absolute', right: 6, top: 290, transform: [{ rotate: '8deg' }] }}><PyreFace mood="feliz" size={112} /></View></Reveal>
        </View></View>
        <Reveal i={3}><View accessible accessibilityRole="header" accessibilityLabel="Treino, comida e sono. Tudo na mesma ficha." style={{ alignItems: 'center', marginBottom: 26 }}>
          <Txt size={Math.min(34, w / 10.4)} weight="bold" center>Treino, comida e sono.</Txt>
          <Mark delay={1100} style={{ marginTop: 2 }}><Txt size={Math.min(40, w / 7.6)} weight="hand" center>Tudo na mesma ficha</Txt></Mark>
        </View></Reveal>
        <Reveal i={5}><View style={{ gap: 6 }}>
          <Button title="Começar" variant="light" onPress={() => router.push('/onboarding')} />
          <Button title="Já tenho conta" variant="outline" plain onPress={() => router.push({ pathname: '/login', params: { mode: 'login' } })} />
        </View></Reveal>
      </ScrollView>
    </SafeAreaView>
  );
}
