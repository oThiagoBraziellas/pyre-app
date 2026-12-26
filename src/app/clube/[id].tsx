import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { social } from '@/integration/social';
import { useStore } from '@/state/store';
import { Button, Card, Gap, IconButton, Muted, Row, Screen, Section, Sheet, TopBar, Txt } from '@/ui/components';
import { goBack } from '@/ui/nav';
import { Avatar, ClubArt, Inside, Loading, openPerson, Posts, Retry, SafetySheet } from '@/ui/social';
import { usePages, useRemote, useSocial, why } from '@/ui/social/state';
import { colors, radius } from '@/ui/theme';

export default function Clube() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { status, version, bump } = useSocial();
  const inside = status === 'dentro';
  const toast = useStore((s) => s.showToast);
  const club = useRemote(() => social.club(id), `${id}-${version}`, inside);
  const c = club.data?.club;
  const pages = usePages((before) => social.feed('clubes', { club: id, before }).then((r) => ({ items: r.posts, next: r.next })), `clube-${id}-${version}-${c?.iAmIn}`, inside && !!c?.iAmIn);
  const [menu, setMenu] = useState(false); const [report, setReport] = useState(false);
  const [busy, setBusy] = useState(false);
  const back = () => goBack('/comunidade' as never);
  const act = async (f: () => Promise<unknown>, after?: () => void) => { setBusy(true); try { await f(); bump(); after?.(); } catch (e) { toast(why(e)); } finally { setBusy(false); setMenu(false); } };
  const top = club.data?.ranking[0]?.days ?? 1;
  return <Screen>
    <TopBar onBack={back} right={c ? <IconButton name="ellipsis-horizontal" label="Opções do clube" onPress={() => setMenu(true)} /> : null} />
    <Inside>{!c ? club.error ? <Retry error={club.error} onRetry={club.reload} /> : <Loading /> : <>
      <View style={{ borderRadius: radius.lg, overflow: 'hidden' }}><ClubArt club={c} width="100%" height={180} /></View>
      <Txt size={34} weight="display" accessibilityRole="header" style={{ marginTop: 16 }}>{c.name}</Txt>
      <Muted num>{c.members} {c.members === 1 ? 'pessoa' : 'pessoas'}{c.city ? ` · ${c.city}` : ''}</Muted>
      {c.about ? <Txt style={{ marginTop: 10 }}>{c.about}</Txt> : null}<Gap h={16} />
      {c.iAmIn ? <Button title="Publicar no clube" icon="add" onPress={() => router.push(`/publicar?club=${id}` as never)} /> : <Button title="Entrar no clube" loading={busy} onPress={() => act(() => social.join(id, true))} />}
      <Section title="Semana do clube" right={<Muted size={13}>dias de treino publicados</Muted>} />
      {club.data!.ranking.length ? <Card style={{ gap: 6 }}>{club.data!.ranking.map((r, i) => <Pressable key={r.person.handle} accessibilityRole="button" accessibilityLabel={`${i + 1}º, ${r.person.name}, ${r.days} dias`} onPress={() => openPerson(r.person)} style={{ minHeight: 48, justifyContent: 'center' }}>
        <Row style={{ gap: 12 }}><Txt size={20} weight="display" num style={{ width: 22 }}>{i + 1}</Txt><Avatar person={r.person} size={36} />
          <View style={{ flex: 1 }}><Txt weight="medium" numberOfLines={1}>{r.person.name}</Txt><View style={{ height: 6, marginTop: 4, borderRadius: 3, width: `${Math.max(8, r.days / top * 100)}%`, backgroundColor: colors.accent }} /></View><Txt size={22} weight="display" num>{r.days}</Txt></Row></Pressable>)}</Card>
        : <Muted>Ninguém treinou nesta semana ainda. O treino conta quando é publicado no clube.</Muted>}
      <Section title="Quem está" />
      <Row style={{ flexWrap: 'wrap', gap: 10 }}>{club.data!.members.map((m) => <Pressable key={m.handle} accessibilityRole="button" accessibilityLabel={`Perfil de ${m.name}`} onPress={() => openPerson(m)}><Avatar person={m} size={48} /></Pressable>)}</Row>
      <Section title="Publicações" />
      {!c.iAmIn ? <Muted>Entre no clube para ver o que o grupo publica.</Muted> : <Posts pages={pages} empty={<Muted>Nada publicado no clube ainda.</Muted>} />}
    </>}</Inside>
    {c && !c.mine && !c.iAmIn ? <SafetySheet visible={menu} onClose={() => setMenu(false)} target="clube" id={id} onHidden={back} /> : c ? <Sheet visible={menu} onClose={() => setMenu(false)}>
      <Txt size={19} weight="semibold">{c.name}</Txt><Muted size={14}>{c.mine ? 'Apagar o clube também apaga as publicações dele.' : 'Suas publicações no clube continuam lá.'}</Muted><Gap />
      {c.mine ? <Button title="Apagar clube" variant="danger" loading={busy} onPress={() => act(() => social.removeClub(id), back)} /> : <Button title="Sair do clube" variant="danger" loading={busy} onPress={() => act(() => social.join(id, false))} />}
      {c.mine ? null : <><Gap h={8} /><Button title="Denunciar clube" icon="flag-outline" variant="ghost" onPress={() => { setMenu(false); setReport(true); }} /></>}
      <Gap h={8} /><Button title="Cancelar" variant="outline" plain onPress={() => setMenu(false)} /></Sheet> : null}
    {report ? <SafetySheet visible onClose={() => setReport(false)} target="clube" id={id} onHidden={back} /> : null}
  </Screen>;
}
