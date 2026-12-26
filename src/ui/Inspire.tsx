import React from 'react';
import { ScrollView, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import type { ModuleKey, Profile } from '@/state/models';
import { useStore } from '@/state/store';
import { Muted, Press, Section, Txt } from './components';
import { colors, radius } from './theme';

type Idea = { photo: number; title: string; to: string; module: ModuleKey; for?: (p: Profile) => boolean };
// Fotos de banco livre (assets/fotos/LICENSE.md). São ideias do app, nunca publicações nem usuários.
const IDEAS: Idea[] = [
  { photo: require('../../assets/fotos/forca.webp'), title: 'Monte sua semana de força', to: '/treino/programas', module: 'treino', for: (p) => p.trainingType === 'musculacao' },
  { photo: require('../../assets/fotos/parque.webp'), title: 'Corra sem pressa', to: '/corrida', module: 'treino', for: (p) => p.trainingType === 'corrida' },
  { photo: require('../../assets/fotos/largada.webp'), title: 'Tiros curtos', to: '/treino/intervalo', module: 'treino', for: (p) => p.trainingType === 'esportes' },
  { photo: require('../../assets/fotos/salada.webp'), title: 'Um prato que fecha a proteína', to: '/dieta/receitas', module: 'dieta' },
  { photo: require('../../assets/fotos/academia.webp'), title: 'Aprenda um exercício novo', to: '/treino/biblioteca', module: 'treino', for: (p) => p.place !== 'casa' },
  { photo: require('../../assets/fotos/ioga.webp'), title: 'Quinze minutos de mobilidade', to: '/treino/programas', module: 'treino', for: (p) => p.place === 'casa' },
  { photo: require('../../assets/fotos/estudo.webp'), title: 'Um bloco de foco', to: '/estudos', module: 'estudos' },
  { photo: require('../../assets/fotos/cama.webp'), title: 'Durma no mesmo horário', to: '/sono', module: 'sono' },
  { photo: require('../../assets/fotos/cafe.webp'), title: 'Café da manhã em dez minutos', to: '/dieta/receitas', module: 'dieta' },
];

export function Inspire({ title = 'Para se inspirar' }: { title?: string }) {
  const me = useStore((s) => s.data.profile.me);
  const on = useStore((s) => s.data.settings.main?.modules);
  if (!me || !on) return null;
  const list = IDEAS.filter((x) => on[x.module]).sort((a, b) => Number(!!b.for?.(me)) - Number(!!a.for?.(me)));
  if (!list.length) return null;
  return <View><Section title={title} right={<Muted size={12}>Fotos: StockSnap</Muted>} />
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 12, paddingHorizontal: 20 }}>
      {list.map((x) => <Press key={x.title} accessibilityRole="button" accessibilityLabel={x.title} onPress={() => router.push(x.to as never)}>
        <View style={{ width: 216, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surface }}>
          <Image source={x.photo} contentFit="cover" style={{ width: 216, height: 232 }} accessible={false} />
          <View style={{ padding: 14, minHeight: 74 }}><Txt size={21} weight="display" numberOfLines={2}>{x.title}</Txt></View>
        </View>
      </Press>)}
    </ScrollView></View>;
}
