import React from 'react';
import { router } from 'expo-router';
import { useWindowDimensions, View } from 'react-native';
import { Card, Icon, IconButton, ListItem, Muted, Press, Row, Screen, Txt, type IconName } from '../components';
import { colors, radius } from '../theme';
import { Reveal } from '../motion';
import { MiniBars } from '../charts';
import { Columns } from './Columns';
import { useSocial } from '../social/state';
import { QuickMenu } from '../QuickMenu';

/** Topo das áreas: título à esquerda; registro rápido, busca e avisos à direita. */
export function HubBar({ title, note }: { title: string; note?: string }) {
  const { width } = useWindowDimensions();
  const unread = useSocial((s) => s.unread);
  return <Row style={{ gap: 8, minHeight: 64, paddingTop: 6, marginBottom: 14, alignItems: 'flex-start' }}>
    <View style={{ flex: 1, paddingTop: 4 }}><Txt size={width < 360 ? 25 : 28} weight="bold" accessibilityRole="header">{title}</Txt>{note ? <Muted size={14} num style={{ marginTop: 2 }}>{note}</Muted> : null}</View>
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

/** Duas colunas; sozinho na linha, o cartão não estica. */
export const Grid = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
  {React.Children.toArray(children).map((c, i) => <View key={i} style={{ flexGrow: 1, flexBasis: '45%', maxWidth: '49%' }}>{c}</View>)}
</View>;

/** Cartão de dado: nome, número e a semana embaixo quando ela existe. */
export function DataCard({ icon, name, value, note, to, week }: { icon: IconName; name: string; value: string; note?: string; to: string; week?: { days: string[]; values: number[]; today: string } }) {
  return <Card style={{ minHeight: 128, padding: 14, gap: 10, justifyContent: 'space-between' }} onPress={() => router.push(to as never)}>
    <Row style={{ gap: 7 }}><Icon name={icon} size={18} /><Txt size={14} weight="semibold" style={{ flex: 1 }} numberOfLines={1}>{name}</Txt></Row>
    <View><Txt size={value.length > 11 ? 17 : 26} weight="bold" num={value.length <= 11}>{value}</Txt>{note ? <Muted size={13} num numberOfLines={2}>{note}</Muted> : null}</View>
    {week ? <MiniBars {...week} height={30} /> : null}
  </Card>;
}

/** Ações curtas da área, três por linha. */
export function Actions({ items }: { items: (readonly [string, IconName, string])[] }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{items.map(([title, icon, to]) => <Press key={title} box={{ flexGrow: 1, flexBasis: '30%' }} accessibilityRole="button" onPress={() => router.push(to as never)}
    style={{ flexGrow: 1, minHeight: 78, borderRadius: radius.card, backgroundColor: colors.surface, padding: 8, gap: 8, alignItems: 'center', justifyContent: 'center' }}>
    <Icon name={icon} size={22} /><Txt size={13} weight="semibold" center>{title}</Txt></Press>)}</View>;
}
