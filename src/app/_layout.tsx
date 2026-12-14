import { MotionProvider, Reduced } from '@/ui/motion';
import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold } from '@expo-google-fonts/inter';
import { useStore } from '@/state/store';
import { refreshSession, startSyncLoop } from '@/integration/sync';
import { WebShell } from '@/ui/WebShell';
import { ToastHost } from '@/ui/ToastHost';
import { colors } from '@/ui/theme';

export default function RootLayout() {
  return <MotionProvider><AppRoot /></MotionProvider>;
}

function AppRoot() {
  const reduced = React.useContext(Reduced);
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold });
  const ready = useStore((s) => s.ready);
  const init = useStore((s) => s.init);
  useEffect(() => { void init().then(async () => { await refreshSession(); startSyncLoop(); }); }, [init]);

  return (
    <SafeAreaProvider>
      <WebShell>
        <StatusBar style="light" />
        {!fontsLoaded || !ready ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
            <ActivityIndicator color={colors.accent} />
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
