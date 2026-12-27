import { MotionProvider, Reduced } from '@/ui/motion';
import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Redirect, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_800ExtraBold } from '@expo-google-fonts/figtree';
import { BarlowCondensed_800ExtraBold } from '@expo-google-fonts/barlow-condensed/800ExtraBold';
import { Oxanium_600SemiBold } from '@expo-google-fonts/oxanium';
import { useStore } from '@/state/store';
import { refreshSession, startSyncLoop } from '@/integration/sync';
import { WebShell } from '@/ui/WebShell';
import { ToastHost } from '@/ui/ToastHost';
import { ScreenFailed } from '@/ui/ScreenFailed';
import { preloadScreens } from '@/ui/preload';
import { startHealthSync } from '@/health';
import { startWatch } from '@/watch';
import { useReminders } from '@/state/reminders';
import { recoverRun } from '@/run/tracker';
import { useSocial } from '@/ui/social/state';
import { colors } from '@/ui/theme';

export const unstable_settings = { screenErrorBoundary: ScreenFailed };

export default function RootLayout() {
  return <MotionProvider><AppRoot /></MotionProvider>;
}

// Sem conta só abre o que está aqui. Tela nova nasce fechada.
const OPEN = ['index', 'welcome', 'login', 'termos', 'privacidade', 'redefinir-senha', '+not-found'];
function Gate({ name, children }: { name: string; children: React.ReactElement }) {
  const auth = useStore((s) => !!s.auth);
  const onboarded = useStore((s) => s.onboarded);
  if (OPEN.includes(name)) return children;
  if (!auth) return <Redirect href="/welcome" />;
  if (!onboarded && name !== 'onboarding' && name !== 'conta') return <Redirect href="/onboarding" />;
  return children;
}

function AppRoot() {
  const reduced = React.useContext(Reduced);
  const [fontsLoaded] = useFonts({ Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_800ExtraBold, Oxanium_600SemiBold, BarlowCondensed_800ExtraBold });
  const ready = useStore((s) => s.ready);
  const init = useStore((s) => s.init);
  useEffect(() => { void init().then(async () => { await recoverRun().catch(() => {}); await refreshSession(); startSyncLoop(); }); }, [init]);
  useEffect(() => (ready ? startHealthSync() : undefined), [ready]);
  useEffect(() => (ready ? startWatch() : undefined), [ready]);
  const user = useStore((s) => s.auth?.userId);
  useEffect(() => { if (ready && user) preloadScreens(); }, [ready, user]);
  useReminders();
  // Conversa e notificação novas acendem o ponto em qualquer tela.
  const loadSocial = useSocial((s) => s.load);
  useEffect(() => { void loadSocial(); if (!user || !ready) return; const id = setInterval(() => void loadSocial(), 60000); return () => clearInterval(id); }, [loadSocial, user, ready]);

  return (
    <SafeAreaProvider>
      <WebShell>
        <StatusBar style="light" />
        {!fontsLoaded || !ready ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
            <ActivityIndicator color={colors.textMuted} />
          </View>
        ) : (
          <Stack screenLayout={({ route, children }) => <Gate name={route.name}>{children}</Gate>} screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: reduced ? 'none' : 'fade' }}>
            <Stack.Screen name="replan" options={{ presentation: 'transparentModal', animation: reduced ? 'none' : 'fade' }} />
          </Stack>
        )}
        <ToastHost />
      </WebShell>
    </SafeAreaProvider>
  );
}
