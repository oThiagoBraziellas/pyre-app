import React, { useContext, useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, useWindowDimensions, View } from 'react-native';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, Row, Txt, useTapFeedback } from '@/ui/components';
import { colors, radius } from '@/ui/theme';
import { destinations, section, visible } from '@/ui/navigation/destinations';
import { Reduced } from '@/ui/motion';
import { breakpoints } from '@/ui/tokens';
import { useStore } from '@/state/store';
import { QuickMenu } from '@/ui/QuickMenu';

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
  return (
    <Row style={{ paddingTop: 8, paddingBottom: Math.max(bottom, 8), paddingHorizontal: 8, gap: 8, backgroundColor: colors.bg, borderTopWidth: 1, borderColor: colors.border }}>
      <Row accessibilityRole="tablist" onLayout={(e) => setBar(e.nativeEvent.layout.width)} style={{ flex: 1 }}>
        {bar && at >= 0 ? <Animated.View aria-hidden style={{ position: 'absolute', left: cell / 2 - 24, top: 0, width: 48, height: 32, borderRadius: radius.md, backgroundColor: colors.accent, transform: [{ translateX: x }] }} /> : null}
        {tabs.map(({ key, title, icon }) => {
          const active = current === key;
          return (
            <Pressable key={key} accessibilityRole="tab" aria-selected={active} accessibilityLabel={title}
              onPress={() => { const route = state.routes.find(r => r.name === key); if (route) { tap(); navigateToTab(route.key); } }}
              style={{ flex: 1, minHeight: 52, alignItems: 'center', gap: 3 }}>
              <View style={{ height: 32, justifyContent: 'center' }}><Icon name={active ? icon.replace('-outline', '') as typeof icon : icon} size={21} color={active ? colors.onPrimary : colors.textMuted} /></View>
              <Txt size={11} weight="semibold" color={active ? colors.text : colors.textMuted} numberOfLines={1}>{title}</Txt>
            </Pressable>
          );
        })}
      </Row>
      {quick ? <QuickMenu /> : null}
    </Row>
  );
}

export default function TabsLayout() {
  return <Tabs tabBar={props => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}>
    {/* todas as telas da pasta declaradas, como antes do redesign */}
    {[...destinations.map(d => d.key), 'assistente', 'planejamento', 'perfil'].map(name => <Tabs.Screen key={name} name={name} />)}
  </Tabs>;
}
