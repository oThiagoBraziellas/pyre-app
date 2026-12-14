import React from 'react';
import { Pressable, View } from 'react-native';
import { Tabs } from 'expo-router/js-tabs';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '@/state/store';
import { Icon, IconName, Txt } from '@/ui/components';
import { colors } from '@/ui/theme';

const TABS: Record<string, { label: string; icon: IconName; iconOn: IconName; module?: 'treino' | 'dieta' | 'estudos' }> = {
  hoje: { label: 'Hoje', icon: 'calendar-outline', iconOn: 'calendar' },
  treino: { label: 'Treino', icon: 'barbell-outline', iconOn: 'barbell', module: 'treino' },
  dieta: { label: 'Dieta', icon: 'nutrition-outline', iconOn: 'nutrition', module: 'dieta' },
  estudos: { label: 'Estudos', icon: 'book-outline', iconOn: 'book', module: 'estudos' },
  perfil: { label: 'Perfil', icon: 'person-outline', iconOn: 'person' },
};

function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const modules = useStore((s) => s.data.settings.main?.modules);
  return (
    <View style={{ flexDirection: 'row', backgroundColor: colors.bg, borderTopColor: colors.border, borderTopWidth: 1, paddingBottom: Math.max(insets.bottom, 10), paddingTop: 10 }}>
      {state.routes.map((route, i) => {
        const t = TABS[route.name];
        if (!t || (t.module && modules && !modules[t.module])) return null;
        const on = state.index === i;
        return (
          <Pressable key={route.key} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={t.label}
            onPress={() => { if (!on) navigateToTab(route.key); }} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
            <Icon name={on ? t.iconOn : t.icon} size={24} color={on ? colors.accent : colors.textMuted} />
            <Txt size={12} weight="medium" color={on ? colors.accent : colors.textMuted}>{t.label}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}>
      <Tabs.Screen name="hoje" />
      <Tabs.Screen name="treino" />
      <Tabs.Screen name="dieta" />
      <Tabs.Screen name="estudos" />
      <Tabs.Screen name="perfil" />
    </Tabs>
  );
}
