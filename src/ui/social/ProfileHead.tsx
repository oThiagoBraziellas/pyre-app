import React from 'react';
import { View } from 'react-native';
import type { SocialProfile } from '@/integration/social';
import { Muted, Row, Txt } from '../components';
import { Avatar } from './index';

export function ProfileHead({ p }: { p: SocialProfile }) {
  return <View><Row style={{ gap: 16 }}><Avatar person={p} size={84} /><View style={{ flex: 1 }}><Txt size={30} weight="display" accessibilityRole="header" numberOfLines={2}>{p.name}</Txt><Muted>@{p.handle}</Muted></View></Row>
    {p.bio ? <Txt style={{ marginTop: 12 }}>{p.bio}</Txt> : null}
    <Row style={{ gap: 26, marginTop: 14 }}>{([[p.posts, p.posts === 1 ? 'publicação' : 'publicações'], [p.followers, p.followers === 1 ? 'seguidor' : 'seguidores'], [p.following, 'seguindo']] as const).map(([n, l]) => <View key={l}><Txt size={24} weight="display" num>{n}</Txt><Muted size={13}>{l}</Muted></View>)}</Row></View>;
}
