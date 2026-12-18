import React from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, Txt, useTapFeedback } from '@/ui/components';
import { colors } from '@/ui/theme';
import { destinations, section, visibleDestinations } from '@/ui/navigation/destinations';
import { breakpoints } from '@/ui/tokens';
import { useStore } from '@/state/store';
import { Reveal } from '@/ui/motion';

function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const tap = useTapFeedback();
  const { bottom } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const modules = useStore(s => s.data.settings.main?.modules);
  if (width >= breakpoints.desktop) return null;
  const routeName = state.routes[state.index].name;
  const current = ['assistente', 'perfil'].includes(routeName) ? 'mais' : section(routeName);
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', paddingBottom: Math.max(bottom, 8), backgroundColor: colors.surface, borderTopColor: colors.border, borderTopWidth: 1 }}>
      {visibleDestinations(modules).map(({ key, title, icon }) => {
        const active = current === key;
        const symbol = <Icon name={icon} size={23} color={active ? colors.text : colors.textMuted} />;
        return (
          <Pressable key={key} accessibilityRole="tab" aria-selected={active} accessibilityLabel={title}
            onPress={() => { const route = state.routes.find(r => r.name === key); if (route) { if (!active) tap(); navigateToTab(route.key); } }} style={{ flex: 1, minHeight: 66, alignItems: 'center', justifyContent: 'flex-end', gap: 5, paddingBottom: 4 }}>
            {active && <View style={{ position: 'absolute', top: 0, height: 3, width: 28, backgroundColor: colors.accent }} />}
            {active ? <Reveal>{symbol}</Reveal> : symbol}
            <Txt size={width < 390 ? 10 : 11} weight={active ? 'bold' : 'medium'} color={active ? colors.text : colors.textMuted}>
              {key === 'dieta' && width < 390 ? 'Dieta' : title}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return <Tabs tabBar={props => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}>
    {[...destinations.map(d => d.key), 'performance', 'planejamento', 'evolucao', 'assistente', 'estudos', 'perfil'].map(name => <Tabs.Screen key={name} name={name} />)}
  </Tabs>;
}
