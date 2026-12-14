import React from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Gap, LogoP, Txt, Wordmark } from '@/ui/components';
import { MANNEQUINS } from '@/ui/mannequins';
import { colors } from '@/ui/theme';

const panels = [
  { key: '022' as const, rot: '-6deg', y: 24 },
  { key: '006' as const, rot: '0deg', y: 0 },
  { key: '184' as const, rot: '6deg', y: 24 },
];

export default function Welcome() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ alignItems: 'center', paddingTop: 24 }}><Wordmark size={34} /></View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 28, height: 280 }}>
        {panels.map((p) => (
          <View key={p.key} style={{ width: '30%', height: 250, marginTop: p.y, transform: [{ rotate: p.rot }], borderRadius: 22, overflow: 'hidden', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
            <Image source={MANNEQUINS[p.key].M} style={{ flex: 1 }} contentFit="contain" accessibilityIgnoresInvertColors />
            <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 90, backgroundColor: 'rgba(104,7,18,0.35)' }} />
          </View>
        ))}
      </View>
      <View style={{ alignItems: 'center', marginTop: 12 }}>
        <View style={{ padding: 22, borderRadius: 80, backgroundColor: 'rgba(225,6,0,0.18)' }}><LogoP size={56} /></View>
        <Gap h={24} />
        <Txt size={30} weight="bold" center style={{ lineHeight: 38 }}>{'Cada treino.\nCada meta.\nTudo em um só dia.'}</Txt>
      </View>
      <View style={{ flex: 1 }} />
      <View style={{ paddingHorizontal: 24, paddingBottom: 24 }}>
        <Button title="Começar" iconRight="arrow-forward" onPress={() => router.push('/onboarding')} />
        <Gap h={16} />
        <Button title="Já tenho conta" variant="outline" small onPress={() => router.push({ pathname: '/login', params: { mode: 'login' } })} style={{ borderColor: 'transparent' }} />
      </View>
    </SafeAreaView>
  );
}
