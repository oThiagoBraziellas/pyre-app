import React from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PyreHero } from '@/ui/mascot';
import { Button, Muted, Txt, Wordmark } from '@/ui/components';
import { Embers, Flames } from '@/ui/Fire';
import { Reveal } from '@/ui/motion';
import { colors, radius } from '@/ui/theme';

export default function Welcome() {
  const { width, height } = useWindowDimensions();
  const w = Math.min(width - 40, 520);
  const hero = Math.max(300, Math.min(height * 0.5, 460));
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 20, gap: 22, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
        <Reveal from="escala"><View style={{ height: hero, borderRadius: radius.sheet, overflow: 'hidden', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 26 }}>
          <Flames /><Embers height={hero} />
          <View style={{ position: 'absolute', top: 22, left: 22 }}><Wordmark /></View>
          <PyreHero mood="feliz" size={Math.min(hero * 0.86, w)} color="#FFD43B" label="Pyre, o mascote" />
        </View></Reveal>
        <Reveal i={2} style={{ flex: 1 }}>
          <Txt size={46} weight="bold" accessibilityRole="header">{'Treine.\nO resto se encaixa.'}</Txt>
          <Muted size={17} style={{ marginTop: 10 }}>Musculação e corrida no centro. Comida, sono e estudo em segundos.</Muted>
        </Reveal>
        <Reveal i={4}><View style={{ gap: 10 }}>
          <Button title="Começar" onPress={() => router.push('/onboarding')} />
          <Button title="Já tenho conta" variant="ghost" onPress={() => router.push({ pathname: '/login', params: { mode: 'login' } })} />
        </View></Reveal>
      </ScrollView>
    </SafeAreaView>
  );
}
