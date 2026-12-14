import React from 'react';
import { View, ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { useStore } from '@/state/store';
import { MANNEQUINS, type MannequinKey } from './mannequins';
import { colors } from './theme';

// Única mídia de exercício permitida: boneco 3D cinza fosco, variação M/F conforme o perfil.
export function Mannequin({ k, size = 64, glow, style }: { k?: string; size?: number; glow?: boolean; style?: ViewStyle }) {
  const sex = useStore((s) => s.data.profile.me?.sex ?? 'M');
  const key = (k && k in MANNEQUINS ? k : '006') as MannequinKey;
  return (
    <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>
      {glow ? <View style={{ position: 'absolute', width: size * 0.8, height: size * 0.8, borderRadius: size, backgroundColor: colors.accent, opacity: 0.22 }} /> : null}
      <Image source={MANNEQUINS[key][sex]} style={{ width: size, height: size }} contentFit="contain" accessibilityLabel="Boneco 3D do exercício" />
    </View>
  );
}
