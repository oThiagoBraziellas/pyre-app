import { MotionProvider, Reduced } from '@/ui/motion';
import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_800ExtraBold } from '@expo-google-fonts/figtree';
import { Oxanium_600SemiBold } from '@expo-google-fonts/oxanium';
import { useStore } from '@/state/store';
import { refreshSession, startSyncLoop } from '@/integration/sync';
import { WebShell } from '@/ui/WebShell';
import { ToastHost } from '@/ui/ToastHost';
import { recoverRun } from '@/run/tracker';
import { colors } from '@/ui/theme';

export default function RootLayout() {
  return <MotionProvider><AppRoot /></MotionProvider>;
}

function AppRoot() {
  const reduced = React.useContext(Reduced);
  const [fontsLoaded] = useFonts({ Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_800ExtraBold, Oxanium_600SemiBold, CoveredByYourGrace: require('../../assets/fontes/CoveredByYourGrace.ttf') });
  const ready = useStore((s) => s.ready);
  const init = useStore((s) => s.init);
  useEffect(() => { void init().then(async () => { await recoverRun().catch(() => {}); await refreshSession(); startSyncLoop(); }); }, [init]);

  return (
    <SafeAreaProvider>
      <WebShell>
        <StatusBar style="light" />
        {!fontsLoaded || !ready ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
            <ActivityIndicator color={colors.textMuted} />
          </View>
        ) : (
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: reduced ? 'none' : 'fade' }}>
            <Stack.Screen name="replan" options={{ presentation: 'transparentModal', animation: reduced ? 'none' : 'fade' }} />
          </Stack>
        )}
        <ToastHost />
      </WebShell>
    </SafeAreaProvider>
  );
}
