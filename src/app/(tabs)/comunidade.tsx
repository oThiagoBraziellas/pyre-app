import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { social } from '@/integration/social';
import { Button, Field, Gap, ListItem, Muted, Screen, Section } from '@/ui/components';
import { HubBar } from '@/ui/layout/Hub';
import { Palco } from '@/ui/Palco';
import { Avatar, ClubCard, Inside, Loading, openPerson, Retry } from '@/ui/social';
import { useRemote, useSocial } from '@/ui/social/state';

export default function Comunidade() {
  const load = useSocial((s) => s.load);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  return <Screen><HubBar title="Comunidade" /><Inside><Directory /></Inside></Screen>;
}

function Directory() {
  const version = useSocial((s) => s.version);
  const [text, setText] = useState(''); const [q, setQ] = useState('');
  useEffect(() => { const id = setTimeout(() => setQ(text.trim()), 350); return () => clearTimeout(id); }, [text]);
  const clubs = useRemote(() => social.clubs({ q }), `clubes-${q}-${version}`);
  const people = useRemote(() => social.people(q), `pessoas-${q}-${version}`);
  const list = clubs.data?.clubs;
  const mine = list?.filter((c) => c.iAmIn) ?? []; const others = list?.filter((c) => !c.iAmIn) ?? [];
  return <>
    <Palco move="remo" title="Todo treino conta para o clube" titleSize={30} art={150} bottom={<Button title="Criar clube" icon="add" variant="light" style={{ marginTop: 12 }} onPress={() => router.push('/clube/novo' as never)} />} />
    <Gap h={16} /><Field label="Buscar clube ou pessoa" placeholder="Buscar clube ou pessoa" value={text} onChangeText={setText} maxLength={40} />
    {!list ? clubs.error ? <Retry error={clubs.error} onRetry={clubs.reload} /> : <Loading /> : <>
      {mine.length ? <><Section title="Meus clubes" /><View style={{ gap: 10 }}>{mine.map((c) => <ClubCard key={c.id} club={c} />)}</View></> : null}
      <Section title={q ? 'Clubes encontrados' : 'Clubes para entrar'} />
      {others.length ? <View style={{ gap: 10 }}>{others.map((c) => <ClubCard key={c.id} club={c} />)}</View> : <Muted>{q ? 'Nenhum clube com esse nome.' : mine.length ? 'Você já está em todos.' : 'Nenhum clube ainda. Crie o primeiro e chame a sua turma.'}</Muted>}</>}
    <Section title="Pessoas" />
    {people.data?.people.length ? people.data.people.map((p) => <ListItem key={p.handle} left={<Avatar person={p} size={44} />} title={p.name} subtitle={`@${p.handle}`} onPress={() => openPerson(p)} />)
      : people.data ? <Muted>{q ? 'Ninguém com esse nome.' : 'Quem entrar na comunidade aparece aqui.'}</Muted> : people.error ? <Muted>{people.error}</Muted> : null}
  </>;
}
