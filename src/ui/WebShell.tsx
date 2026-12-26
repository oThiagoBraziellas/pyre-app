import React, { useEffect, useState } from 'react';
import { Platform, Pressable, useWindowDimensions, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { colors, radius } from './theme';
import { breakpoints, sizes } from './tokens';
import { Icon, IconButton, Row, Txt, Wordmark, type IconName } from './components';
import { section, visible } from './navigation/destinations';
import { useStore } from '@/state/store';

// Campo dentro de caixa (testID composer): o foco aparece na caixa inteira.
// O que o navegador desenha sozinho também segue a paleta.
const CSS = `
*{scrollbar-width:thin;scrollbar-color:${colors.borderStrong} transparent}
::selection{background:${colors.accent};color:${colors.onPrimary}}
input,textarea{caret-color:${colors.accent}}
.maplibregl-ctrl-top-right{max-width:calc(100% - 72px)}
.maplibregl-ctrl.maplibregl-ctrl-attrib{background:${colors.glass};color:${colors.textMuted};font-size:11px}
.maplibregl-ctrl-attrib a{color:${colors.textMuted}!important}
.maplibregl-ctrl-attrib-button{filter:invert(1)}
:focus-visible{outline:2px solid ${colors.textMuted}!important;outline-offset:2px}
[data-testid=composer]:focus-visible,[data-testid=linha]:focus-visible{outline:none!important}
:has(>[data-testid=linha]:focus-visible){border-bottom-color:${colors.accent}!important}
:has(>[data-testid=composer]:focus-visible){outline:2px solid ${colors.textMuted}}`;

const extra: readonly { key: string; title: string; icon: IconName }[] = [
  { key: 'hoje', title: 'Seu dia', icon: 'today-outline' },
  { key: 'evolucao', title: 'Evolução', icon: 'stats-chart-outline' },
  { key: 'conversas', title: 'Conversas', icon: 'chatbubble-outline' },
  { key: 'assistente', title: 'Assistente', icon: 'help-buoy-outline' },
];

export function WebShell({ children }: { children: React.ReactNode }) {
  const route = usePathname().split('/')[1];
  const { width } = useWindowDimensions();
  const [compact, setCompact] = useState(false);
  const inside = useStore(s => !!s.auth && s.onboarded);
  const modules = useStore(s => s.data.settings.main?.modules);
  const links: { key: string; title: string; icon: IconName }[] = [...visible(modules), ...extra];
  const entry = !inside || ['welcome','onboarding','login','redefinir-senha'].includes(route);
  const desktop = !entry && width >= breakpoints.desktop;
  const wide = ['hoje','treino','dieta','evolucao','planejamento','agenda'].includes(route);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    return () => style.remove();
  }, []);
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
      {desktop && <View style={{ width: compact ? sizes.narrowRail : sizes.rail, padding: 12, gap: 2, borderRightWidth: 1, borderColor: colors.border }}>
        <Row style={{ justifyContent: 'space-between', paddingLeft: compact ? 0 : 10, marginBottom: 20 }}>
          {!compact && <Wordmark />}
          <IconButton label={compact ? 'Expandir menu' : 'Recolher menu'} name="menu" onPress={() => setCompact(!compact)} />
        </Row>
        {links.map(({ key, title, icon }) => {
          const active = (extra.some((x) => x.key === route) ? route : section(route)) === key;
          return <Pressable key={key} accessibilityLabel={title} accessibilityRole="link" aria-selected={active}
            onPress={() => router.navigate(('/' + key) as never)}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, minHeight: 44,
              borderRadius: radius.md, backgroundColor: active ? colors.accent : pressed ? colors.surface : 'transparent',
              marginTop: key === 'hoje' ? 20 : 0 })}>
            <Icon name={icon} size={sizes.icon} color={active ? colors.text : colors.textMuted} />
            {!compact && <Txt weight="medium" color={active ? colors.text : colors.textMuted}>{title}</Txt>}
          </Pressable>;
        })}
      </View>}
      <View style={{ flex: 1, minWidth: 0, alignItems: 'center' }}>
        <View style={{ flex: 1, width: '100%', maxWidth: entry ? 480 : wide ? 1080 : route === 'corrida' ? undefined : 720 }}>
          {children}
        </View>
      </View>
    </View>
  );
}
