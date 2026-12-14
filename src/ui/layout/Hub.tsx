import React from 'react';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { IconButton, Row, Screen, Txt, Icon, type IconName } from '../components';
import { colors } from '../theme';
import { Reveal } from '../motion';
import { Columns } from './Columns';
import { useStore } from '@/state/store';

export function Hub({ title, main, detail }: { title: string; main: React.ReactNode; detail: React.ReactNode }) {
  const name = useStore(s => s.data.profile.me?.name);
  return <Screen>
    <Row style={{ paddingVertical: 20, gap: 8 }}>
      <Txt weight="bold" size={27} style={{ flex: 1 }}>{title}</Txt>
      <IconButton name="search-outline" label="Buscar" onPress={() => router.push('/busca')} />
      <Pressable accessibilityLabel="Meu perfil" accessibilityRole="button" onPress={() => router.push('/perfil')}
        style={{ width: 44, height: 44, justifyContent: 'center', borderRadius: 22, backgroundColor: colors.surface3 }}>
        <Txt center weight="semibold">{name?.slice(0,1).toUpperCase() || 'P'}</Txt>
      </Pressable>
    </Row>
    <Reveal><Columns main={main} detail={detail} /></Reveal>
  </Screen>;
}

export function LinkRow({ icon, title, note, to }: { icon: IconName; title: string; note?: string; to: string }) {
  return <Pressable accessibilityRole="link" onPress={() => router.push(to as never)}
    style={({ pressed }) => ({ paddingVertical: 19, borderBottomWidth: 1, borderColor: colors.border, backgroundColor: pressed ? colors.surface : 'transparent', flexDirection: 'row', alignItems: 'center', gap: 14 })}>
    <Icon name={icon} size={22} />
    <View style={{ flex: 1 }}>
      <Txt weight="semibold" size={17}>{title}</Txt>
      {note ? <Txt size={13} color={colors.textMuted}>{note}</Txt> : null}
    </View>
    <Icon name="chevron-forward" size={17} color={colors.textMuted} />
  </Pressable>;
}
