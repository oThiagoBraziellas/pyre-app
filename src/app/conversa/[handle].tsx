import React, { useCallback, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { social, type Message } from '@/integration/social';
import { Button, IconButton, Muted, Row, Screen, Txt } from '@/ui/components';
import { goBack } from '@/ui/nav';
import { ago, Avatar, Inside, Loading, openPerson, Retry, SafetySheet } from '@/ui/social';
import { Composer } from '@/ui/social/Composer';
import { useRemote, useSocial, why } from '@/ui/social/state';
import { useStore } from '@/state/store';
import { colors, radius } from '@/ui/theme';

export default function Conversa() {
  const { handle } = useLocalSearchParams<{ handle: string }>();
  const { status, load } = useSocial();
  const inside = status === 'dentro';
  const chat = useRemote(() => social.chat(handle), handle, inside);
  const { data, error, reload } = chat;
  const [older, setOlder] = useState<{ of: string; items: Message[]; next: string | null } | null>(null);
  const [bad, setBad] = useState<Message | null>(null); const [menu, setMenu] = useState(false); const [busy, setBusy] = useState(false);
  // shortcut: consulta a cada 5 s, trocar por WebSocket quando houver muita conversa ao mesmo tempo.
  useFocusEffect(useCallback(() => { if (!inside) return; const id = setInterval(() => void reload(), 5000); return () => { clearInterval(id); void load(); }; }, [inside, reload, load]));
  const past = older?.of === handle ? older : null;
  const next = past ? past.next : data?.next ?? null;
  const all = data ? [...data.messages, ...(past?.items ?? [])].filter((m, i, l) => l.findIndex((x) => x.id === m.id) === i).sort((a, b) => b.at - a.at) : [];
  const more = async () => { if (!next || busy) return; setBusy(true); try { const r = await social.chat(handle, next); setOlder({ of: handle, items: [...(past?.items ?? []), ...r.messages], next: r.next }); } catch (e) { useStore.getState().showToast(why(e)); } finally { setBusy(false); } };
  const send = async (text: string, id: string) => { const { message } = await social.send(handle, id, text); if (data) chat.set({ ...data, messages: [message, ...data.messages.filter((m) => m.id !== message.id)] }); };
  return <Screen scroll={false} style={{ paddingBottom: 12 }}><KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
    <Row style={{ minHeight: 60, marginLeft: -12, gap: 4 }}><IconButton name="chevron-back" label="Voltar" onPress={() => goBack('/conversas' as never)} />
      {data ? <Pressable accessibilityRole="button" accessibilityLabel={`Perfil de ${data.person.name}`} onPress={() => openPerson(data.person)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 }}><Avatar person={data.person} size={38} /><Txt size={18} weight="semibold" numberOfLines={1} style={{ flex: 1 }}>{data.person.name}</Txt></Pressable> : <View style={{ flex: 1 }} />}
      {data ? <IconButton name="ellipsis-horizontal" label="Opções da conversa" onPress={() => setMenu(true)} /> : null}</Row>
    <Inside>{!data ? error ? <Retry error={error} onRetry={reload} /> : <Loading /> : <>
      <FlatList inverted data={all} keyExtractor={(m) => m.id} style={{ flex: 1 }} contentContainerStyle={{ paddingVertical: 12, gap: 6 }} ListFooterComponent={next ? <Button title="Mensagens antigas" variant="outline" small loading={busy} onPress={more} /> : undefined}
        renderItem={({ item: m }) => <Pressable disabled={m.mine} accessibilityRole={m.mine ? undefined : 'button'} accessibilityLabel={m.mine ? undefined : `${m.text}. Opções da mensagem`} onPress={() => setBad(m)} style={{ alignSelf: m.mine ? 'flex-end' : 'flex-start', maxWidth: '82%' }}>
          <View style={{ backgroundColor: m.mine ? colors.accent : colors.surface3, borderRadius: radius.lg, paddingHorizontal: 14, paddingVertical: 9 }}><Txt>{m.text}</Txt><Txt size={11} color={m.mine ? colors.onPrimary : colors.textMuted} style={{ alignSelf: 'flex-end' }}>{ago(m.at)}</Txt></View></Pressable>} />
      {!all.length ? <Muted center style={{ marginBottom: 16 }}>Mande a primeira mensagem.</Muted> : null}
      {data.canMessage ? <Composer placeholder="Escrever" max={1000} onSend={send} /> : <Muted center size={14} style={{ paddingVertical: 12 }}>Dá para escrever quando {data.person.name} seguir você.</Muted>}
      <SafetySheet visible={menu} onClose={() => setMenu(false)} target="pessoa" id={handle} person={data.person} onHidden={() => goBack('/conversas' as never)} />
      {bad ? <SafetySheet visible onClose={() => setBad(null)} target="mensagem" id={bad.id} /> : null}
    </>}</Inside>
  </KeyboardAvoidingView></Screen>;
}
