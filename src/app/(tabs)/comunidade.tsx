import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { social, type PostKind } from '@/integration/social';
import { Button, Field, IconButton, ListItem, Muted, Row, Screen, Section, Txt } from '@/ui/components';
import { HubBar, LinkRow } from '@/ui/layout/Hub';
import { Avatar, ClubCard, Inside, KindChips, Loading, openPerson, Posts, Retry } from '@/ui/social';
import { usePages, useRemote, useSocial } from '@/ui/social/state';
import { colors, radius } from '@/ui/theme';

const TABS = [['explorar', 'Explorar'], ['clubes', 'Clubes']] as const;

export default function Comunidade() {
  const { load, status, unread } = useSocial();
  const moderator = useSocial((s) => s.moderator);
  const [tab, setTab] = useState<'explorar' | 'clubes'>('explorar');
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  const inside = status === 'dentro';
  return <Screen><HubBar title="Comunidade" />
    <Inside title="Treine com outras pessoas">
      <Row style={{ gap: 8, marginBottom: 14 }}>
        <Row accessibilityRole="tablist" style={{ flex: 1, gap: 8 }}>{TABS.map(([k, l]) => <Pressable key={k} accessibilityRole="tab" aria-selected={tab === k} onPress={() => setTab(k)}
          style={{ minHeight: 44, paddingHorizontal: 16, justifyContent: 'center', borderRadius: radius.pill, backgroundColor: tab === k ? colors.text : colors.surface2 }}><Txt weight="semibold" color={tab === k ? colors.onLight : colors.text}>{l}</Txt></Pressable>)}</Row>
        <IconButton name="chatbubble-outline" label="Conversas" size={22} dot={unread.messages > 0} onPress={() => router.push('/conversas' as never)} />
      </Row>
      {tab === 'explorar' ? <Explore /> : <Directory />}
    </Inside>
    {inside ? <><Section title="Segurança" />
      <LinkRow title="Minhas denúncias" note="O que você denunciou e a resposta" icon="flag-outline" to="/denuncias" />
      <LinkRow title="Privacidade e bloqueios" icon="ban-outline" to="/perfil-social" />
      {/* o servidor confere a permissão em cada pedido; aqui só evita mostrar o que a pessoa não pode abrir */}
      {moderator ? <LinkRow title="Moderação" note="Denúncias esperando decisão" icon="shield-checkmark-outline" to="/moderacao" /> : null}</> : null}
  </Screen>;
}

function Explore() {
  const version = useSocial((s) => s.version);
  const [kind, setKind] = useState<PostKind | null>(null);
  const people = useRemote(() => social.people(), `gente-${version}`);
  const pages = usePages((before) => social.feed('explorar', { kind, before }).then((r) => ({ items: r.posts, next: r.next })), `explorar-${kind}-${version}`);
  const { reload } = pages;
  useFocusEffect(useCallback(() => { void reload(); }, [reload]));
  return <>
    {people.data?.people.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, marginBottom: 14 }} contentContainerStyle={{ gap: 14, paddingHorizontal: 20 }}>
      {people.data.people.map((p) => <Pressable key={p.handle} accessibilityRole="button" accessibilityLabel={`Perfil de ${p.name}`} onPress={() => openPerson(p)} style={{ width: 70, alignItems: 'center', gap: 6 }}>
        <Avatar person={p} size={64} /><Txt size={12} weight="medium" center numberOfLines={1} style={{ width: 70 }}>{p.name.split(' ')[0]}</Txt></Pressable>)}
    </ScrollView> : null}
    <Row style={{ gap: 8 }}><Muted style={{ flex: 1 }}>Publicações</Muted><Button title="Publicar" icon="add" variant="ghost" small onPress={() => router.push('/publicar' as never)} /></Row>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingVertical: 4 }}><KindChips all value={kind} onChange={setKind} /></ScrollView>
    <Posts pages={pages} empty={<Muted style={{ marginTop: 16 }}>{kind ? 'Ninguém publicou isso ainda.' : 'Ninguém publicou ainda.'}</Muted>} />
  </>;
}

function Directory() {
  const version = useSocial((s) => s.version);
  const [text, setText] = useState(''); const [q, setQ] = useState('');
  useEffect(() => { const id = setTimeout(() => setQ(text.trim()), 350); return () => clearTimeout(id); }, [text]);
  const clubs = useRemote(() => social.clubs({ q }), `clubes-${q}-${version}`);
  const people = useRemote(() => social.people(q), `pessoas-${q}-${version}`);
  const pages = usePages((before) => social.feed('clubes', { before }).then((r) => ({ items: r.posts, next: r.next })), `clubes-${version}`);
  const list = clubs.data?.clubs;
  const mine = list?.filter((c) => c.iAmIn) ?? []; const others = list?.filter((c) => !c.iAmIn) ?? [];
  const create = <Button title="Criar clube" icon="add" variant="ghost" small onPress={() => router.push('/clube/novo' as never)} />;
  return <>
    <Field label="Buscar clube ou pessoa" placeholder="Buscar clube ou pessoa" value={text} onChangeText={setText} maxLength={40} />
    {!list ? clubs.error ? <Retry error={clubs.error} onRetry={clubs.reload} /> : <Loading /> : <>
      {mine.length ? <><Section title="Meus clubes" right={create} /><View style={{ gap: 10 }}>{mine.map((c) => <ClubCard key={c.id} club={c} />)}</View></> : null}
      <Section title={q ? 'Clubes encontrados' : 'Clubes para entrar'} right={mine.length ? undefined : create} />
      {others.length ? <View style={{ gap: 10 }}>{others.map((c) => <ClubCard key={c.id} club={c} />)}</View> : <Muted>{q ? 'Nenhum clube com esse nome.' : mine.length ? 'Você já está em todos.' : 'Nenhum clube ainda. Crie o primeiro e chame a sua turma.'}</Muted>}</>}
    {mine.length ? <><Section title="Publicações dos seus clubes" /><Posts pages={pages} empty={<Muted>Nenhuma publicação nos seus clubes.</Muted>} /></> : null}
    <Section title="Pessoas" />
    {people.data?.people.length ? people.data.people.map((p) => <ListItem key={p.handle} left={<Avatar person={p} size={44} />} title={p.name} subtitle={`@${p.handle}`} onPress={() => openPerson(p)} />)
      : people.data ? <Muted>{q ? 'Ninguém com esse nome.' : 'Quem entrar na comunidade aparece aqui.'}</Muted> : people.error ? <Muted>{people.error}</Muted> : null}
  </>;
}
