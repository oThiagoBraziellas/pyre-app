import React from 'react';
import { router } from 'expo-router';
import { Pressable } from 'react-native';
import { IconButton, ListItem, Screen, TopBar, Txt, Icon, type IconName } from '../components';
import { colors } from '../theme';
import { Reveal } from '../motion';
import { Columns } from './Columns';
import { useStore } from '@/state/store';

// Busca, assistente e perfil, iguais em todo destino principal.
export function HubActions() {
  const name = useStore(s => s.data.profile.me?.name);
  return <>
    <IconButton name="search-outline" label="Buscar" onPress={() => router.push('/busca')} />
    <IconButton name="chatbubble-ellipses-outline" label="Assistente" onPress={() => router.push('/assistente')} />
    <Pressable accessibilityLabel="Meu perfil" accessibilityRole="button" onPress={() => router.push('/perfil')}
      style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
      <Txt center size={13} weight="semibold" style={{ width: 30, lineHeight: 30, borderRadius: 15, overflow: 'hidden', backgroundColor: colors.surface3 }}>{name?.slice(0, 1).toUpperCase() || 'P'}</Txt>
    </Pressable>
  </>;
}

export function Hub({ title, main, detail }: { title: string; main: React.ReactNode; detail: React.ReactNode }) {
  return <Screen>
    <TopBar title={title} right={<HubActions />} />
    <Reveal><Columns main={main} detail={detail} /></Reveal>
  </Screen>;
}

export function LinkRow({ icon, title, note, to }: { icon: IconName; title: string; note?: string; to: string }) {
  return <ListItem left={<Icon name={icon} color={colors.textMuted} />} title={title} subtitle={note} onPress={() => router.push(to as never)} />;
}
