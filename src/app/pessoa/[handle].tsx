import React, { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { social, type Post, type SocialProfile } from '@/integration/social';
import { useStore } from '@/state/store';
import { Button, Gap, IconButton, Muted, Row, Screen, TopBar } from '@/ui/components';
import { goBack } from '@/ui/nav';
import { Inside, Posts, SafetySheet } from '@/ui/social';
import { ProfileHead } from '@/ui/social/ProfileHead';
import { usePages, useSocial, why } from '@/ui/social/state';

export default function Pessoa() {
  const { handle } = useLocalSearchParams<{ handle: string }>();
  const { status, version, bump, load } = useSocial();
  const toast = useStore((s) => s.showToast);
  const [profile, setProfile] = useState<SocialProfile | null>(null);
  const [menu, setMenu] = useState(false);
  const [busy, setBusy] = useState(false);
  const pages = usePages<Post>((before) => social.person(handle, before).then((r) => { setProfile(r.profile); return { items: r.posts, next: r.next }; }), `${handle}-${version}`, status === 'dentro');
  const p = profile?.handle === handle ? profile : null;
  const follow = async () => { if (!p) return; setBusy(true); try { setProfile((await social.follow(handle, !p.iFollow)).profile); void load(); } catch (e) { toast(why(e)); } finally { setBusy(false); } };
  return <Screen>
    <TopBar onBack={() => goBack('/comunidade' as never)} right={p && !p.isMe ? <IconButton name="ellipsis-horizontal" label="Opções do perfil" onPress={() => setMenu(true)} /> : null} />
    <Inside>
      {p ? <><ProfileHead p={p} /><Gap h={16} />
        {p.isMe ? <Button title="Editar perfil" variant="ghost" onPress={() => router.push('/perfil-social' as never)} /> : <Row style={{ gap: 10 }}>
          <Button title={p.iFollow ? 'Seguindo' : 'Seguir'} variant={p.iFollow ? 'ghost' : 'primary'} flex loading={busy} onPress={follow} />
          {p.canMessage ? <Button title="Conversar" icon="chatbubble-outline" variant="outline" flex onPress={() => router.push(`/conversa/${p.handle}` as never)} /> : null}</Row>}
        {!p.isMe && !p.canMessage ? <Muted size={13} style={{ marginTop: 8 }}>Dá para conversar quando {p.name} seguir você.</Muted> : null}
        <Gap /></> : null}
      <Posts pages={pages} empty={<Muted style={{ marginTop: 16 }}>Nenhuma publicação ainda.</Muted>} />
    </Inside>
    {p ? <SafetySheet visible={menu} onClose={() => setMenu(false)} target="pessoa" id={p.handle} person={p} onHidden={() => { bump(); goBack('/comunidade' as never); }} /> : null}
  </Screen>;
}
