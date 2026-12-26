import React, { useContext, useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, useWindowDimensions, View } from 'react-native';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, useTapFeedback } from '@/ui/components';
import { colors, radius } from '@/ui/theme';
import { destinations, section, visible } from '@/ui/navigation/destinations';
import { Reduced } from '@/ui/motion';
import { BarSpace } from '@/ui/layout/bar';
import { breakpoints } from '@/ui/tokens';
import { useStore } from '@/state/store';
import { QuickMenu } from '@/ui/QuickMenu';

const BAR = 60;
const edge = (bottom: number) => Math.max(bottom, 12);

/** Barra flutuante: só ícones, com a bolha azul que corre até a aba. O nome fica para o leitor de tela. */
function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const tap = useTapFeedback();
  const { bottom } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const modules = useStore((s) => s.data.settings.main?.modules);
  const route = state.routes[state.index].name;
  const current = section(route);
  const tabs = visible(modules); const at = tabs.findIndex((t) => t.key === current);
  const [bar, setBar] = useState(0); const cell = bar / tabs.length;
  const reduced = useContext(Reduced);
  const x = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const to = Math.max(0, at) * cell;
    if (reduced) { x.setValue(to); return; }
    const a = Animated.spring(x, { toValue: to, speed: 18, bounciness: 9, useNativeDriver: Platform.OS !== 'web' });
    a.start();
    return () => a.stop();
  }, [at, cell, reduced, x]);
  const quick = route !== 'assistente' && route !== 'perfil';
  if (width >= breakpoints.desktop) return quick ? <View style={{ position: 'absolute', right: 24, bottom: 24 }}><QuickMenu /></View> : null;
  const dot = Math.min(46, cell - 2);
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: edge(bottom), paddingHorizontal: 12, alignItems: 'center' }}>
      {quick ? <View style={{ position: 'absolute', right: 16, bottom: BAR + 12 }}><QuickMenu /></View> : null}
      <View accessibilityRole="tablist" onLayout={(e) => setBar(e.nativeEvent.layout.width - 12)}
        style={{ flexDirection: 'row', width: '100%', maxWidth: 460, height: BAR, paddingHorizontal: 5, alignItems: 'center', borderRadius: radius.pill, backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.borderStrong }}>
        {bar > 0 && at >= 0 ? <Animated.View aria-hidden style={{ position: 'absolute', left: 5 + (cell - dot) / 2, top: (BAR - 2 - dot) / 2, width: dot, height: dot, borderRadius: dot / 2, backgroundColor: colors.accent, transform: [{ translateX: x }] }} /> : null}
        {tabs.map(({ key, title, icon }) => {
          const active = current === key;
          return (
            <Pressable key={key} accessibilityRole="tab" aria-selected={active} accessibilityLabel={title}
              onPress={() => { const to = state.routes.find((r) => r.name === key); if (to) { tap(); navigateToTab(to.key); } }}
              style={{ flex: 1, height: BAR - 2, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={active ? icon.replace('-outline', '') as typeof icon : icon} size={22} color={active ? colors.onPrimary : colors.textMuted} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const { bottom } = useSafeAreaInsets();
  return <BarSpace.Provider value={BAR + edge(bottom) + 12}><Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}>
    {/* todas as telas da pasta declaradas, como antes do redesign */}
    {[...destinations.map((d) => d.key), 'hoje', 'evolucao', 'assistente', 'planejamento'].map((name) => <Tabs.Screen key={name} name={name} />)}
  </Tabs></BarSpace.Provider>;
}
