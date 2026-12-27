import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { social, type Comment } from '@/integration/social';
import { useStore } from '@/state/store';
import { Button, IconButton, Muted, Row, Screen, TopBar, Txt } from '@/ui/components';
import { goBack } from '@/ui/nav';
import { ago, Avatar, Inside, Loading, openPerson, PostCard, Retry, SafetySheet } from '@/ui/social';
import { Composer } from '@/ui/social/Composer';
import { usePages, useRemote, useSocial, why } from '@/ui/social/state';

export default function Publicacao() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const inside = useSocial((s) => s.status === 'dentro');
  const toast = useStore((s) => s.showToast);
  const post = useRemote(() => social.post(id).then((r) => r.post), id, inside);
  const pages = usePages((before) => social.comments(id, before).then((r) => ({ items: r.comments, next: r.next })), id, inside);
  const [bad, setBad] = useState<Comment | null>(null);
  const back = () => goBack('/comunidade' as never);
  const send = async (text: string, key: string) => {
    const { comment } = await social.comment(id, key, text);
    pages.edit((l) => [comment, ...l.filter((x) => x.id !== comment.id)]);
    if (post.data) post.set({ ...post.data, comments: post.data.comments + 1 });
  };
  const remove = async (c: Comment) => { try { await social.removeComment(c.id); pages.edit((l) => l.filter((x) => x.id !== c.id)); if (post.data) post.set({ ...post.data, comments: Math.max(0, post.data.comments - 1) }); } catch (e) { toast(why(e)); } };
  return <Screen footer={post.data ? <Composer placeholder="Comentar" max={500} onSend={send} /> : undefined}>
    <TopBar title="Publicação" onBack={back} />
    <Inside>{!post.data ? post.error ? <Retry error={post.error} onRetry={post.reload} /> : <Loading /> : <>
      <PostCard open={false} post={post.data} onChange={post.set} onRemove={back} />
      <View style={{ paddingTop: 8 }}>{!pages.items ? pages.error ? <Retry error={pages.error} onRetry={pages.reload} /> : <Loading /> : pages.items.length ? pages.items.map((c) => <Row key={c.id} style={{ gap: 12, paddingVertical: 10, alignItems: 'flex-start' }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Perfil de ${c.author.name}`} hitSlop={6} onPress={() => openPerson(c.author)}><Avatar person={c.author} size={36} /></Pressable>
        <View style={{ flex: 1 }}><Txt size={14} weight="semibold">{c.author.name}<Muted size={13}>  {ago(c.at)}</Muted></Txt><Txt>{c.text}</Txt></View>
        {c.mine || post.data!.mine ? <IconButton name="trash-outline" label="Apagar comentário" onPress={() => remove(c)} /> : <IconButton name="ellipsis-horizontal" label="Opções do comentário" onPress={() => setBad(c)} />}
      </Row>) : <Muted style={{ marginTop: 10 }}>Seja a primeira pessoa a comentar.</Muted>}
        {pages.more ? <Button title="Ver mais" variant="outline" small loading={pages.busy} onPress={pages.more} /> : null}</View>
      {bad ? <SafetySheet visible onClose={() => setBad(null)} target="comentario" id={bad.id} person={bad.author} onHidden={() => pages.edit((l) => l.filter((x) => x.id !== bad.id))} /> : null}
    </>}</Inside>
  </Screen>;
}
