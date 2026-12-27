import React, { useContext, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, useWindowDimensions, View } from 'react-native';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, Txt, useTapFeedback } from '@/ui/components';
import { colors, radius } from '@/ui/theme';
import { bar as tabsFor, section } from '@/ui/navigation/destinations';
import { Reduced } from '@/ui/motion';
import { BarSpace } from '@/ui/layout/bar';
import { breakpoints } from '@/ui/tokens';
import { useStore } from '@/state/store';

const BAR = 64;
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
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: edge(bottom), paddingHorizontal: bar && bar < 330 ? 6 : 12, alignItems: 'center' }}>
      <View accessibilityRole="tablist" onLayout={(e) => setBar(e.nativeEvent.layout.width - 12)}
        style={{ flexDirection: 'row', width: '100%', maxWidth: 460, height: BAR, paddingHorizontal: 5, alignItems: 'center', borderRadius: radius.lg, backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.borderStrong }}>
        {bar > 0 && at >= 0 ? <Animated.View aria-hidden style={{ position: 'absolute', left: 5 + (cell - 44) / 2, top: 6, width: 44, height: 28, borderRadius: 14, backgroundColor: colors.accent, transform: [{ translateX: x }] }} /> : null}
        {tabs.map(({ key, title, icon }) => {
          const active = current === key;
          return (
            <Pressable key={key} accessibilityRole="tab" aria-selected={active} accessibilityLabel={title}
              onPress={() => { const to = state.routes.find((r) => r.name === key); if (to) { tap(); navigateToTab(to.key); } }}
              style={{ flex: 1, height: BAR - 2, alignItems: 'center', paddingTop: 9 }}>
              <Icon name={active ? icon.replace('-outline', '') as typeof icon : icon} size={22} color={active ? colors.onPrimary : colors.textMuted} />
              <Txt size={cell < 60 ? 10 : 11} weight={active ? 'semibold' : 'medium'} color={active ? colors.text : colors.textMuted} numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ marginTop: 5 }}>{title}</Txt>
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
