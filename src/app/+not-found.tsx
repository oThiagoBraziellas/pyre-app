import React from 'react';
import { router } from 'expo-router';
import { Screen, TopBar } from '@/ui/components';
import { PyreEmpty } from '@/ui/mascot';

export default function NotFound() {
  return <Screen><TopBar title="Página não encontrada" /><PyreEmpty move="procurar" action="Voltar ao início" onAction={() => router.replace('/')}>Esse endereço não existe ou mudou de lugar.</PyreEmpty></Screen>;
}
