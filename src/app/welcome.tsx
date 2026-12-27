import React, { useContext, useEffect, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '@/state/store';
import { Button, Muted, Txt, Wordmark } from '@/ui/components';
import type { ArtKey } from '@/ui/figure';
import { PyreFace } from '@/ui/mascot';
import { Reduced, Reveal, useOnScreen } from '@/ui/motion';
import { Ator } from '@/ui/Palco';
import { colors } from '@/ui/theme';

const SHOW: [string, ArtKey][] = [['Treina', 'agachamento'], ['Come', 'comer'], ['Bebe água', 'beber'], ['Estuda', 'ler'], ['Corre', 'corrida'], ['Dorme', 'dormir'], ['E repete', 'vencer']];

export default function Welcome() {
  const { width, height } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const reduced = useContext(Reduced);
  const auth = useStore((s) => !!s.auth);
  const kept = useStore((s) => s.data.profile.me); // registros de antes de a conta ser obrigatória
  const visible = useOnScreen();
  const [n, setN] = useState(0);
  useEffect(() => { if (reduced || !visible) return; const t = setInterval(() => setN((x) => (x + 1) % SHOW.length), 2600); return () => clearInterval(t); }, [reduced, visible]);
  if (auth) return <Redirect href="/" />;
  const w = Math.min(width, 480);
  const art = Math.min(w * 0.86, Math.max(150, height - 480));
  const [word, move] = SHOW[n];
  return <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ flexGrow: 1 }}>
    <View style={{ flexGrow: 1, minHeight: art + 190, paddingTop: top + 20, paddingHorizontal: 22, backgroundColor: colors.accent, overflow: 'hidden' }}>
      <Wordmark />
      <View accessible accessibilityRole="header" accessibilityLabel="Treina, come, bebe água, estuda, corre, dorme e repete." style={{ marginTop: 18, height: 86 }}>
        <Reveal key={word} from="direita"><Txt size={w < 360 ? 66 : 82} weight="display" color={colors.onPrimary}>{word}</Txt></Reveal>
      </View>
      <View style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'flex-end', marginRight: -10, paddingBottom: 10 }}><Ator move={move} size={art} color={colors.onPrimary} /></View>
    </View>
    <View style={{ paddingHorizontal: 22, paddingTop: 22, paddingBottom: bottom + 18 }}>
      <PyreFace mood="feliz" size={104} style={{ position: 'absolute', left: 14, top: -74 }} />
      <Txt size={30} weight="display" style={{ marginTop: 16 }}>{kept ? `${kept.name.split(' ')[0]}, sua ficha está guardada` : 'Treino, refeições, estudo e sono no mesmo plano'}</Txt>
      <Muted style={{ marginTop: 4, marginBottom: 18 }}>{kept ? 'Entre ou crie uma conta. O que você já anotou neste aparelho vai junto.' : 'Você escolhe as áreas. Quando um horário muda, o Pyre mostra onde encaixar o resto.'}</Muted>
      <Button title="Criar minha conta" onPress={() => router.push({ pathname: '/login', params: { mode: 'criar' } })} />
      <Button title="Já tenho conta" variant="outline" plain onPress={() => router.push({ pathname: '/login', params: { mode: 'login' } })} />
    </View>
  </ScrollView>;
}
