import React, { useEffect, useState } from 'react';
import { Platform, Pressable, useWindowDimensions, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { colors } from './theme';
import { breakpoints, sizes } from './tokens';
import { Icon, IconButton, LogoP, Row, Txt, Wordmark, type IconName } from './components';
import { visibleDestinations, section } from './navigation/destinations';
import { useStore } from '@/state/store';

const shortcuts: readonly { key: string; title: string; icon: IconName }[] = [
  { key: 'assistente', title: 'Assistente', icon: 'chatbubble-ellipses-outline' },
  { key: 'busca', title: 'Buscar', icon: 'search-outline' },
  { key: 'perfil', title: 'Meu perfil', icon: 'person-circle-outline' },
];

export function WebShell({ children }: { children: React.ReactNode }) {
  const route = usePathname().split('/')[1];
  const { width } = useWindowDimensions();
  const [compact, setCompact] = useState(false);
  const onboarded = useStore(s => s.onboarded);
  const modules = useStore(s => s.data.settings.main?.modules);
  const links = [...visibleDestinations(modules), ...shortcuts];
  const entry = !onboarded || ['welcome','onboarding','login'].includes(route);
  const desktop = !entry && width >= breakpoints.desktop;
  const wide = ['hoje','performance','planejamento','evolucao','agenda'].includes(route);
  useEffect(() => {
    if (Platform.OS !== 'web' || entry) return;
    const shortcut = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'k') return;
      e.preventDefault();
      if (route !== 'busca') router.push('/busca');
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [entry, route]);
  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.bg }}>
      {desktop && <View style={{ width: compact ? sizes.narrowRail : sizes.rail, padding: 14, gap: 6, borderRightWidth: 1, borderColor: colors.border, backgroundColor: colors.outside }}>
        <Row style={{ justifyContent: 'space-between', paddingVertical: 14, marginBottom: 24 }}>
          {!compact && <Wordmark />}
          <IconButton label={compact ? 'Expandir menu' : 'Recolher menu'} name="menu" onPress={() => setCompact(!compact)} />
        </Row>
        {links.map(({ key, title, icon }) => {
          const active = section(route) === key;
          return <Pressable key={key} accessibilityLabel={title} accessibilityRole="link" aria-current={active ? "page" : undefined}
            onPress={() => router.navigate(('/' + key) as never)}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 11, minHeight: 52,
              borderLeftWidth: 3, borderLeftColor: active ? colors.accent : 'transparent', borderRadius: 15, backgroundColor: active ? colors.surface3 : pressed ? colors.surface : 'transparent',
              marginTop: key === 'busca' ? 30 : 0 })}>
            {key === 'assistente' ? <LogoP size={24} color={colors.text} /> : <Icon name={icon} size={23} color={active ? colors.text : colors.textMuted} />}
            {!compact && <Txt weight={active ? 'bold' : 'medium'} color={active ? colors.text : colors.textMuted}>{title}</Txt>}
          </Pressable>;
        })}
      </View>}
      <View style={{ flex: 1, minWidth: 0, alignItems: 'center' }}>
        <View style={{ flex: 1, width: '100%', maxWidth: entry ? 580 : wide ? 1480 : 820 }}>
          {children}
        </View>
      </View>
    </View>
  );
}
