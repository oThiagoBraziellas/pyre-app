import React from 'react';
import { Redirect, router } from 'expo-router';
import { useStore } from '@/state/store';
import { Button, Gap, Muted, Txt } from '@/ui/components';
import { Entrada } from '@/ui/Cartaz';

export default function Welcome() {
  const auth = useStore((s) => !!s.auth);
  if (auth) return <Redirect href="/" />;
  return <Entrada tall>
    <Txt accessibilityRole="header" size={34} weight="bold">{'Seu dia inteiro,\nnuma linha só.'}</Txt>
    <Muted size={16} style={{ marginTop: 8, marginBottom: 24 }}>Treino, comida, estudo e sono se ajeitam em volta dos seus horários.</Muted>
    <Button title="Criar conta" variant="light" onPress={() => router.push({ pathname: '/login', params: { mode: 'criar' } })} />
    <Gap h={6} />
    <Button title="Já tenho conta" variant="outline" plain onPress={() => router.push('/login')} />
  </Entrada>;
}
