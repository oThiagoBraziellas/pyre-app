import React from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, LogoP, Txt } from '@/ui/components';
import { colors } from '@/ui/theme';
import { destinations, section } from '@/ui/navigation/destinations';
import { breakpoints } from '@/ui/tokens';
import { Reveal } from '@/ui/motion';

function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const { bottom } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  if (width >= breakpoints.desktop) return null;
  const current = section(state.routes[state.index].name);
  return (
    <View style={{ flexDirection: 'row', paddingBottom: Math.max(bottom, 8), backgroundColor: colors.surface, borderTopColor: colors.border, borderTopWidth: 1 }}>
      {destinations.map(({ key, title, icon }) => {
        const active = current === key;
        const ai = key === 'assistente';
        const symbol = ai ? <View style={{ width: 46, height: 46, marginTop: -12, borderRadius: 17, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}><LogoP size={24} /></View>
          : <Icon name={icon} size={23} color={active ? colors.signal : colors.textMuted} />;
        return (
          <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: active }} accessibilityLabel={title}
            onPress={() => { const route = state.routes.find(r => r.name === key); if (route) navigateToTab(route.key); }} style={{ flex: ai ? 0.9 : 1, minHeight: 66, alignItems: 'center', justifyContent: 'flex-end', gap: 5, paddingBottom: 4 }}>
            {active ? <Reveal>{symbol}</Reveal> : symbol}
            <Txt size={width < 390 ? 10 : 11} weight={active ? 'bold' : 'medium'} color={active ? colors.text : colors.textMuted}>
              {key === 'planejamento' && width < 430 ? 'Planejar' : key === 'performance' && width < 360 ? 'Corpo' : title}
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
    {[...destinations.map(d => d.key), 'treino', 'dieta', 'estudos', 'perfil'].map(name => <Tabs.Screen key={name} name={name} />)}
  </Tabs>;
}
