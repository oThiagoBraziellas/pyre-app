import React, { useContext, useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, useWindowDimensions, View } from 'react-native';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, Txt, useTapFeedback } from '@/ui/components';
import { Reduced } from '@/ui/motion';
import { colors } from '@/ui/theme';
import { destinations, section, visible } from '@/ui/navigation/destinations';
import { breakpoints } from '@/ui/tokens';
import { useStore } from '@/state/store';
import { QuickMenu } from '@/ui/QuickMenu';

function TabIcon({ active, children }: { active: boolean; children: React.ReactNode }) {
  const reduced = useContext(Reduced);
  const t = useRef(new Animated.Value(active ? 1 : 0)).current;
  useEffect(() => {
    if (reduced) t.setValue(active ? 1 : 0);
    else Animated.spring(t, { toValue: active ? 1 : 0, speed: 18, bounciness: active ? 12 : 0, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [active, t, reduced]);
  return <View style={{ width: 54, height: 32, alignItems: 'center', justifyContent: 'center' }}>
    <Animated.View style={{ position: 'absolute', width: 54, height: 32, borderRadius: 16, backgroundColor: colors.accent, opacity: t, transform: [{ scaleX: t.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }} />
    {children}
  </View>;
}

function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const tap = useTapFeedback();
  const { bottom } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const modules = useStore((s) => s.data.settings.main?.modules);
  const route = state.routes[state.index].name;
  const quick = route !== 'assistente' && route !== 'perfil';
  if (width >= breakpoints.desktop) return quick ? <QuickMenu bottom={24} /> : null;
  const current = section(route);
  return (<>
    {quick ? <QuickMenu bottom={Math.max(bottom, 8) + 78} /> : null}
    <View style={{ flexDirection: 'row', paddingBottom: Math.max(bottom, 8), backgroundColor: colors.bg, borderTopColor: colors.border, borderTopWidth: 1 }}>
      {visible(modules).map(({ key, title, icon }) => {
        const active = current === key;
        return (
          <Pressable key={key} accessibilityRole="tab" aria-selected={active} accessibilityLabel={title}
            onPress={() => { const route = state.routes.find(r => r.name === key); if (route) { tap(); navigateToTab(route.key); } }} style={{ flex: 1, minHeight: 64, alignItems: 'center', justifyContent: 'center', gap: 3 }}>
            <TabIcon active={active}><Icon name={active ? icon.replace('-outline', '') as typeof icon : icon} size={22} color={active ? colors.onPrimary : colors.textMuted} /></TabIcon>
            <Txt size={11} weight="medium" color={active ? colors.text : colors.textMuted}>
              {title}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  </>);
}

export default function TabsLayout() {
  return <Tabs tabBar={props => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}>
    {/* todas as telas da pasta declaradas, como antes do redesign */}
    {[...destinations.map(d => d.key), 'assistente', 'planejamento', 'perfil'].map(name => <Tabs.Screen key={name} name={name} />)}
  </Tabs>;
}
