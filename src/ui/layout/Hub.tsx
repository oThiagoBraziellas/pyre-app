import React from 'react';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { IconButton, ListItem, Screen, TopBar, Txt, Icon, type IconName } from '../components';
import { colors } from '../theme';
import { Reveal } from '../motion';
import { PyreFace } from '../mascot';
import { Columns } from './Columns';
import { useStore } from '@/state/store';
import { useNow } from '../hooks';
import { streakLabel, useTraining } from '../training';

/** Topo igual em todo destino principal: perfil e sequência de um lado, busca e assistente do outro. */
export function HubBar({ title, note }: { title: string; note?: string }) {
  const me = useStore((s) => s.data.profile.me);
  const on = useStore((s) => s.data.settings.main?.modules.treino);
  const { weeks } = useTraining(useNow().date).streak;
  const { min } = useNow();
  const mood = min >= 22 * 60 || min < 5 * 60 ? 'sono' : weeks ? 'feliz' : 'normal';
  return <View><TopBar title={title} note={note} left={<>
    <Pressable accessibilityLabel="Meu perfil" accessibilityRole="button" onPress={() => router.push('/perfil')} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
      <Txt center size={13} weight="semibold" style={{ width: 32, lineHeight: 32, borderRadius: 9, overflow: 'hidden', backgroundColor: colors.accent }}>{me?.name.slice(0, 1).toUpperCase() || 'P'}</Txt>
    </Pressable>
    {on ? <Pressable accessibilityRole="button" accessibilityLabel={`Sequência: ${streakLabel({ weeks }).toLowerCase()}`} onPress={() => router.push('/evolucao')} style={{ height: 44, minWidth: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3 }}>
      <Icon name={weeks ? 'flame' : 'flame-outline'} size={20} color={weeks ? colors.accent : colors.textMuted} /><Txt size={15} weight="semibold" num>{weeks}</Txt>
    </Pressable> : null}
  </>} right={<>
    <IconButton name="search-outline" label="Buscar" onPress={() => router.push('/busca')} />
    <IconButton name="chatbubble-ellipses-outline" label="Assistente" onPress={() => router.push('/assistente')} />
  </>} />
    <PyreFace mood={mood} play size={56} style={{ position: 'absolute', right: -2, bottom: note ? 6 : -14 }} />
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
