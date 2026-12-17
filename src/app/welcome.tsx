import React from 'react';
import { ScrollView, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/ui/theme';
import { Button, Txt, Wordmark } from '@/ui/components';

export default function Welcome() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, alignItems: 'center', paddingVertical: 24 }}>
        <View style={{ marginVertical: 10 }}><Wordmark /></View>
        <Image source={require('../../assets/welcome.webp')} contentFit="contain"
          style={{ width: '100%', maxWidth: 430, aspectRatio: 756 / 620 }} />
        <Txt size={20} weight="bold" center style={{ lineHeight: 24 }}>
          {'Cada treino.\nCada meta.\nTudo em um só dia.'}
        </Txt>
        <View style={{ flex: 1, minHeight: 24 }} />
        <View style={{ width: '100%', maxWidth: 430, paddingHorizontal: 18, gap: 6 }}>
          <Button title="Começar" iconRight="arrow-forward" onPress={() => router.push('/onboarding')} />
          <Button title="Já tenho conta" variant="outline" small onPress={() => router.push({ pathname: '/login', params: { mode: 'login' } })} style={{ borderColor: 'transparent' }} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
