import React from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, Row, useTapFeedback } from '@/ui/components';
import { colors, radius } from '@/ui/theme';
import { destinations, section, visible } from '@/ui/navigation/destinations';
import { breakpoints } from '@/ui/tokens';
import { useStore } from '@/state/store';
import { QuickMenu } from '@/ui/QuickMenu';

function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const tap = useTapFeedback();
  const { bottom } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const modules = useStore((s) => s.data.settings.main?.modules);
  const route = state.routes[state.index].name;
  const quick = route !== 'assistente' && route !== 'perfil';
  if (width >= breakpoints.desktop) return quick ? <View style={{ position: 'absolute', right: 24, bottom: 24 }}><QuickMenu /></View> : null;
  const current = section(route);
  return (
    <Row style={{ paddingTop: 8, paddingBottom: Math.max(bottom, 12), gap: 10, justifyContent: 'center', backgroundColor: colors.bg }}>
      <Row accessibilityRole="tablist" style={{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.pill, padding: 5 }}>
        {visible(modules).map(({ key, title, icon }) => {
          const active = current === key;
          return (
            <Pressable key={key} accessibilityRole="tab" aria-selected={active} accessibilityLabel={title}
              onPress={() => { const route = state.routes.find(r => r.name === key); if (route) { tap(); navigateToTab(route.key); } }}
              style={{ width: 54, height: 46, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? colors.surface3 : 'transparent' }}>
              <Icon name={active ? icon.replace('-outline', '') as typeof icon : icon} size={22} color={active ? colors.text : colors.textDim} />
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
