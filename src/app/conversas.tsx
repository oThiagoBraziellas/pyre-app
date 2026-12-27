import React, { useCallback } from 'react';
import { View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { social } from '@/integration/social';
import { Icon, ListItem, Muted, Row, Screen, Section, TopBar, Txt } from '@/ui/components';
import { PyreFace } from '@/ui/mascot';
import { goBack } from '@/ui/nav';
import { ago, Avatar, Inside, Loading, Retry } from '@/ui/social';
import { useRemote, useSocial } from '@/ui/social/state';
import { colors } from '@/ui/theme';

export default function Conversas() {
  const { status, load } = useSocial();
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  return <Screen><TopBar title="Conversas" onBack={() => goBack('/comunidade' as never)} />
    <ListItem left={<PyreFace size={48} />} title="Pyre" subtitle="Seu assistente de treino e rotina" onPress={() => router.push('/assistente')} />
    <Section title="Pessoas" /><Inside title="Converse com quem treina">{status === 'dentro' ? <List /> : null}</Inside></Screen>;
}
function List() {
  const { data, error, reload } = useRemote(() => social.chats(), 'conversas');
  useFocusEffect(useCallback(() => { void reload(); const id = setInterval(() => void reload(), 15000); return () => clearInterval(id); }, [reload]));
  if (!data) return error ? <Retry error={error} onRetry={reload} /> : <Loading />;
  if (!data.chats.length) return <Muted>Nenhuma conversa ainda. Você pode escrever para quem segue você.</Muted>;
  return <>{data.chats.map(({ person, last, unread }) => <ListItem key={person.handle} left={<Avatar person={person} size={48} />} title={person.name} subtitle={`${last.mine ? 'Você: ' : ''}${last.text.replace(/\s+/g, ' ').slice(0, 60)}`} onPress={() => router.push(`/conversa/${person.handle}` as never)}
    right={<View style={{ alignItems: 'flex-end', gap: 4 }}><Muted size={12}>{ago(last.at)}</Muted>{unread ? <View accessibilityLabel={`${unread} não lidas`} style={{ minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent }}><Txt size={12} weight="bold" num>{unread}</Txt></View> : <Row><Icon name="chevron-forward" size={14} color={colors.textDim} /></Row>}</View>} />)}</>;
}
