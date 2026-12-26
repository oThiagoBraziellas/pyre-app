import React from 'react';
import { router } from 'expo-router';
import { Screen, TopBar } from '@/ui/components';
import { ExerciseLibrary } from '@/ui/ExerciseLibrary';

export default function Biblioteca() {
  return (
    <Screen scroll={false}>
      <TopBar scene="supino" title="Exercícios" onBack={() => router.canGoBack() ? router.back() : router.replace('/treino')} />
      <ExerciseLibrary />
    </Screen>
  );
}
