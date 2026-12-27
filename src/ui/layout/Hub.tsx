import React from 'react';
import { router } from 'expo-router';
import { useWindowDimensions, View } from 'react-native';
import { Icon, IconButton, ListItem, Muted, Row, Screen, Txt, type IconName } from '../components';
import { colors } from '../theme';
import { Reveal } from '../motion';
import { Columns } from './Columns';
import { useSocial } from '../social/state';
import { QuickMenu } from '../QuickMenu';

/** Topo das áreas: título à esquerda; registro rápido, busca e avisos à direita. */
export function HubBar({ title, note }: { title: string; note?: string }) {
  const { width } = useWindowDimensions();
  const unread = useSocial((s) => s.unread);
  return <Row style={{ gap: 8, minHeight: 64, paddingTop: 6, marginBottom: 14, alignItems: 'flex-start' }}>
    <View style={{ flex: 1, paddingTop: 4 }}><Txt size={width < 360 ? 28 : 34} weight="display" accessibilityRole="header">{title}</Txt>{note ? <Muted size={14} num style={{ marginTop: 2 }}>{note}</Muted> : null}</View>
    <Row style={{ marginRight: -12 }}>
      <QuickMenu />
      <IconButton name="search-outline" label="Buscar" size={22} onPress={() => router.push('/busca')} />
      <IconButton name="notifications-outline" label="Avisos" size={23} dot={unread.notices > 0} onPress={() => router.push('/avisos')} />
    </Row>
  </Row>;
}

export function Hub({ title, main, detail }: { title: string; main: React.ReactNode; detail: React.ReactNode }) {
  return <Screen>
    <HubBar title={title} />
    <Reveal><Columns main={main} detail={detail} /></Reveal>
  </Screen>;
}

export function LinkRow({ icon, title, note, to }: { icon: IconName; title: string; note?: string; to: string }) {
  return <ListItem left={<Icon name={icon} color={colors.textMuted} />} title={title} subtitle={note} onPress={() => router.push(to as never)} />;
}
