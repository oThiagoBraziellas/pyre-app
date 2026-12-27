import React, { useContext, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, useWindowDimensions, View } from 'react-native';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Icon, useTapFeedback } from '@/ui/components';
import { colors, radius } from '@/ui/theme';
import { bar as tabsFor, section } from '@/ui/navigation/destinations';
import { Reduced } from '@/ui/motion';
import { BarSpace } from '@/ui/layout/bar';
import { breakpoints } from '@/ui/tokens';
import { useStore } from '@/state/store';

const BAR = 62;
const edge = (bottom: number) => Math.max(bottom, 12);

/** Barra do celular. No computador o menu lateral faz esse papel. */
function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const tap = useTapFeedback();
  const { bottom } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const modules = useStore((s) => s.data.settings.main?.modules);
  const chosen = useStore((s) => s.data.settings.main?.tabs);
  const tabs = tabsFor(modules, chosen);
  const current = section(state.routes[state.index].name, tabs.map((t) => t.key)); const at = tabs.findIndex((t) => t.key === current);
  const [bar, setBar] = useState(0); const cell = bar / tabs.length;
  const reduced = useContext(Reduced);
  const x = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const to = Math.max(0, at) * cell;
    if (reduced) { x.setValue(to); return; }
    const a = Animated.timing(x, { toValue: to, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' });
    a.start();
    return () => a.stop();
  }, [at, cell, reduced, x]);
  if (width >= breakpoints.desktop) return null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: edge(bottom), paddingTop: 34, paddingHorizontal: bar && bar < 330 ? 6 : 12, alignItems: 'center' }}>
      <Svg pointerEvents="none" aria-hidden width="100%" height="100%" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} preserveAspectRatio="none"><Defs><LinearGradient id="some" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={colors.bg} stopOpacity="0" /><Stop offset="0.45" stopColor={colors.bg} stopOpacity="0.96" /></LinearGradient></Defs><Rect width="100%" height="100%" fill="url(#some)" /></Svg>
      <View accessibilityRole="tablist" onLayout={(e) => setBar(e.nativeEvent.layout.width - 12)}
        style={{ flexDirection: 'row', width: '100%', maxWidth: 400, height: BAR, paddingHorizontal: 5, alignItems: 'center', borderRadius: radius.pill, backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.surface3 }}>
        {bar > 0 && at >= 0 ? <Animated.View aria-hidden style={{ position: 'absolute', left: 5 + (cell - 56) / 2, top: 8, width: 56, height: 44, borderRadius: 22, backgroundColor: colors.track, transform: [{ translateX: x }] }} /> : null}
        {tabs.map(({ key, title, icon }) => {
          const active = current === key;
          return (
            <Pressable key={key} accessibilityRole="tab" aria-selected={active} accessibilityLabel={title}
              onPress={() => { const to = state.routes.find((r) => r.name === key); if (to) { tap(); navigateToTab(to.key); } }}
              style={{ flex: 1, height: BAR - 2, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={icon} size={24} color={active ? colors.text : colors.textMuted} />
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
    {['hoje', 'treino', 'dieta', 'estudos', 'sono', 'areas', 'perfil', 'comunidade', 'evolucao', 'assistente', 'planejamento', 'inicio'].map((name) => <Tabs.Screen key={name} name={name} />)}
  </Tabs></BarSpace.Provider>;
}
