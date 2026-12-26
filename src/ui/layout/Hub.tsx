import React from 'react';
import { router } from 'expo-router';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { Icon, IconButton, ListItem, Muted, Row, Screen, Txt, type IconName } from '../components';
import { colors } from '../theme';
import { Reveal } from '../motion';
import { PyreFace } from '../mascot';
import { Columns } from './Columns';
import { useStore } from '@/state/store';
import { useNow } from '../hooks';
import { useSocial } from '../social/state';
import { streakLabel, useTraining } from '../training';
import { QuickMenu } from '../QuickMenu';
import { breakpoints } from '../tokens';

/** Topo igual em todo módulo: sequência de um lado; busca, conversas e notificações do outro. O Pyre abre o assistente. */
export function HubBar({ title, note }: { title: string; note?: string }) {
  const on = useStore((s) => s.data.settings.main?.modules.treino);
  const wide = useWindowDimensions().width >= breakpoints.desktop;
  const { date, min } = useNow();
  const { weeks } = useTraining(date).streak;
  const unread = useSocial((s) => s.unread);
  const mood = min >= 22 * 60 || min < 5 * 60 ? 'sono' : weeks ? 'feliz' : 'normal';
  return <View style={{ paddingTop: 6, paddingBottom: 14 }}>
    <Row style={{ minHeight: 44 }}>
      <View style={{ flex: 1, alignItems: 'flex-start' }}>{on ? <Pressable accessibilityRole="button" accessibilityLabel={`Sequência: ${streakLabel({ weeks }).toLowerCase()}`} onPress={() => router.push('/evolucao')} style={{ height: 44, minWidth: 44, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Icon name={weeks ? 'flame' : 'flame-outline'} size={21} color={weeks ? colors.accent : colors.textMuted} /><Txt size={15} weight="semibold" num>{weeks}</Txt>
      </Pressable> : null}</View>
      <Row style={{ marginRight: -12 }}>
        {wide ? null : <QuickMenu plain />}
        <IconButton name="search-outline" label="Buscar" size={22} onPress={() => router.push('/busca')} />
        <IconButton name="chatbubble-outline" label="Conversas" size={22} dot={unread.messages > 0} onPress={() => router.push('/conversas' as never)} />
        <IconButton name="notifications-outline" label="Notificações" size={23} dot={unread.notices > 0} onPress={() => router.push('/avisos')} />
      </Row>
    </Row>
    <Row style={{ gap: 12, minHeight: 58 }}>
      <View style={{ flex: 1 }}><Txt size={34} weight="display" accessibilityRole="header">{title}</Txt>{note ? <Muted size={14} style={{ marginTop: 2 }}>{note}</Muted> : null}</View>
      <Pressable accessibilityRole="button" accessibilityLabel="Falar com o Pyre, seu assistente" onPress={() => router.push('/assistente')}><PyreFace mood={mood} size={56} /></Pressable>
    </Row>
  </View>;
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
