import React from 'react';
import { Platform } from 'react-native';
import { router, type ErrorBoundaryProps } from 'expo-router';
import { Button, Gap, Muted, Screen, TopBar } from './components';
import { goBack } from './nav';

/** Uma tela que falhou não derruba o app. O texto técnico do erro fica fora da tela. */
export function ScreenFailed({ retry }: ErrorBoundaryProps) {
  const web = Platform.OS === 'web';
  const offline = web && !navigator.onLine;
  return <Screen>
    <TopBar title="Esta tela não abriu" onBack={() => goBack()} />
    <Muted accessibilityRole="alert">{offline ? 'Você está sem internet e esta tela ainda não tinha sido carregada. O que você já registrou continua salvo neste aparelho.' : 'Seus registros continuam salvos. Tente abrir de novo.'}</Muted>
    <Gap h={18} />
    {/* No navegador o arquivo da tela só é buscado outra vez ao recarregar. */}
    <Button title="Tentar de novo" disabled={offline} onPress={() => { if (web) window.location.reload(); else void retry(); }} />
    <Button title="Ir para Hoje" variant="outline" style={{ marginTop: 10 }} onPress={() => router.replace('/hoje')} />
  </Screen>;
}
