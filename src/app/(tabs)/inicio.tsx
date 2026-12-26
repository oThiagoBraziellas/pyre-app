import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { social, type PostKind } from '@/integration/social';
import { Button, Gap, IconButton, Muted, Row, Screen, Section, Txt } from '@/ui/components';
import { Inspire } from '@/ui/Inspire';
import { DayCard, MyCards } from '@/ui/MyCards';
import { PyreEmpty } from '@/ui/mascot';
import { Avatar, ClubCard, Inside, KindChips, openPerson, Posts } from '@/ui/social';
import { usePages, useRemote, useSocial } from '@/ui/social/state';
import { QuickMenu } from '@/ui/QuickMenu';
import { colors } from '@/ui/theme';
import { breakpoints } from '@/ui/tokens';

export default function Inicio() {
  const [tab, setTab] = useState<'explorar' | 'clubes'>('explorar');
  const { width } = useWindowDimensions(); const narrow = width < 360;
  const { status, unread, load } = useSocial();
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  const inside = status === 'dentro';
  return <Screen>
    <Row style={{ minHeight: 56, marginTop: 4, gap: 16 }}>
      <Row accessibilityRole="tablist" style={{ flex: 1, gap: narrow ? 12 : 18 }}>{(['explorar', 'clubes'] as const).map((k) => <Pressable key={k} accessibilityRole="tab" aria-selected={tab === k} onPress={() => setTab(k)} style={{ minHeight: 44, justifyContent: 'center' }}>
        <Txt size={narrow ? 22 : 27} weight="display" color={tab === k ? colors.text : colors.textDim}>{k === 'explorar' ? 'Explorar' : 'Clubes'}</Txt></Pressable>)}</Row>
      <Row style={{ marginRight: -12 }}>
        {width < breakpoints.desktop ? <QuickMenu plain /> : null}
        {/* em tela estreita não cabem quatro: a busca segue no topo das outras abas */}
        {width >= 385 ? <IconButton name="search-outline" label="Buscar" size={22} onPress={() => router.push('/busca')} /> : null}
        <IconButton name="chatbubble-outline" label="Conversas" size={22} dot={unread.messages > 0} onPress={() => router.push('/conversas' as never)} />
        <IconButton name="notifications-outline" label="Notificações" size={23} dot={unread.notices > 0} onPress={() => router.push('/avisos')} />
      </Row>
    </Row>
    {tab === 'explorar' ? <>
      {inside ? <People /> : <Inspire />}
      <Gap h={18} />
      <DayCard />
      <MyCards />
      <Gap h={22} />
      <Inside title="Veja quem treina com você"><Feed /></Inside>
    </> : <Inside title="Treine junto num clube"><Clubs /></Inside>}
  </Screen>;
}

function People() {
  const version = useSocial((s) => s.version);
  const { data } = useRemote(() => social.people(), `gente-${version}`);
  if (!data?.people.length) return null;
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 14, paddingHorizontal: 20 }}>
    {data.people.map((p) => <Pressable key={p.handle} accessibilityRole="button" accessibilityLabel={`Perfil de ${p.name}`} onPress={() => openPerson(p)} style={{ width: 70, alignItems: 'center', gap: 6 }}>
      <Avatar person={p} size={64} /><Txt size={12} weight="medium" center numberOfLines={1} style={{ width: 70 }}>{p.name.split(' ')[0]}</Txt></Pressable>)}
  </ScrollView>;
}

function Feed() {
  const version = useSocial((s) => s.version);
  const [kind, setKind] = useState<PostKind | null>(null);
  const pages = usePages((before) => social.feed('explorar', { kind, before }).then((r) => ({ items: r.posts, next: r.next })), `explorar-${kind}-${version}`);
  const { reload } = pages;
  useFocusEffect(useCallback(() => { void reload(); }, [reload]));
  return <>
    <Section title="Publicações" />
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingVertical: 4 }}><KindChips all value={kind} onChange={setKind} /></ScrollView>
    <Posts pages={pages} empty={<PyreEmpty move="celular" action="Publicar" onAction={() => router.push('/publicar' as never)}>{kind ? 'Ninguém publicou isso ainda.' : 'Ninguém publicou ainda. A primeira foto pode ser a sua.'}</PyreEmpty>} />
    <Inspire />
  </>;
}

function Clubs() {
  const version = useSocial((s) => s.version);
  const mine = useRemote(() => social.clubs({ mine: true }), `meus-${version}`);
  const pages = usePages((before) => social.feed('clubes', { before }).then((r) => ({ items: r.posts, next: r.next })), `clubes-${version}`);
  const { reload } = pages;
  useFocusEffect(useCallback(() => { void reload(); }, [reload]));
  const clubs = mine.data?.clubs;
  if (clubs && !clubs.length) return <PyreEmpty move="remo" action="Ver clubes" onAction={() => router.push('/comunidade' as never)}>Entre num clube e acompanhe quem treina com você.</PyreEmpty>;
  return <>{clubs ? <View style={{ gap: 10 }}>{clubs.map((c) => <ClubCard key={c.id} club={c} />)}</View> : null}
    <Section title="No clube" right={<Button title="Publicar" icon="add" variant="ghost" small onPress={() => router.push('/publicar' as never)} />} />
    <Posts pages={pages} empty={<Muted>Seu clube ainda não publicou nada.</Muted>} /></>;
}
