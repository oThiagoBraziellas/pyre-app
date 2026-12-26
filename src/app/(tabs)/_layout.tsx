import React from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, Txt } from '@/ui/components';
import { colors } from '@/ui/theme';
import { destinations, section, visible } from '@/ui/navigation/destinations';
import { breakpoints } from '@/ui/tokens';
import { useStore } from '@/state/store';

function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const { bottom } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const modules = useStore((s) => s.data.settings.main?.modules);
  if (width >= breakpoints.desktop) return null;
  const current = section(state.routes[state.index].name);
  return (
    <View style={{ flexDirection: 'row', paddingBottom: Math.max(bottom, 8), backgroundColor: colors.bg, borderTopColor: colors.border, borderTopWidth: 1 }}>
      {visible(modules).map(({ key, title, icon }) => {
        const active = current === key;
        return (
          <Pressable key={key} accessibilityRole="tab" aria-selected={active} accessibilityLabel={title}
            onPress={() => { const route = state.routes.find(r => r.name === key); if (route) navigateToTab(route.key); }} style={{ flex: 1, minHeight: 58, alignItems: 'center', justifyContent: 'center', gap: 3 }}>
            <Icon name={active ? icon.replace('-outline', '') as typeof icon : icon} size={22} color={active ? colors.accent : colors.textMuted} />
            <Txt size={11} weight="medium" color={active ? colors.text : colors.textMuted}>
              {title}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return <Tabs tabBar={props => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}>
    {/* todas as telas da pasta declaradas, como antes do redesign */}
    {[...destinations.map(d => d.key), 'assistente', 'planejamento', 'perfil'].map(name => <Tabs.Screen key={name} name={name} />)}
  </Tabs>;
}
