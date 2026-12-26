import React, { useEffect } from 'react';
import { router } from 'expo-router';
import { isDue } from '@/engines';
import { social, type Notice } from '@/integration/social';
import { useList, useStore } from '@/state/store';
import { hm } from '@/state/time';
import { Button, Icon, ListItem, Muted, Screen, Section, TopBar } from '@/ui/components';
import { useDayPlan, useNow } from '@/ui/hooks';
import { LinkRow } from '@/ui/layout/Hub';
import { goBack } from '@/ui/nav';
import { ago, Avatar, Loading } from '@/ui/social';
import { usePages, useSocial } from '@/ui/social/state';
import { colors } from '@/ui/theme';

const SAID: Record<Notice['kind'], string> = { curtida: 'curtiu sua publicação', comentario: 'comentou na sua publicação', seguidor: 'começou a seguir você', clube: 'entrou no seu clube', moderacao: '' };

export default function Avisos() {
  const { date, min } = useNow();
  const blocks = useDayPlan(date)?.blocks.filter((b) => b.status === 'pendente') ?? [];
  const modules = useStore((s) => s.data.settings.main?.modules);
  const inside = useSocial((s) => s.status === 'dentro');
  const pending = useList('cards').filter((c) => isDue(c, Date.now())).length;
  const due = modules?.estudos ? pending : 0;
  const late = blocks.filter((b) => b.start + b.durationMin <= min);
  const next = blocks.find((b) => b.start > min);
  return <Screen>
    <TopBar scene="celular" title="Notificações" onBack={() => goBack()} />
    <LinkRow title="Escolher o que me avisa" icon="options-outline" to="/notificacoes" />
    <Section title="Seu dia" />
    {next ? <LinkRow title={next.title.replace(' — ', ' · ')} note={`Próximo horário · ${hm(next.start)}`} icon="time-outline" to="/hoje" /> : null}
    {due ? <LinkRow title={`${due} ${due === 1 ? 'cartão' : 'cartões'} para revisar`} icon="book-outline" to="/estudos/revisao" /> : null}
    {late.length ? <LinkRow title={`Em atraso · ${late.length}`} note={late.map((b) => b.title.replace(' — ', ' · ')).join(', ')} icon="calendar-outline" to="/replan" /> : null}
    {!late.length && !due && !next ? <Muted>Tudo em dia.</Muted> : null}
    {inside ? <><Section title="Pessoas" /><People /></> : null}
  </Screen>;
}

function People() {
  const load = useSocial((s) => s.load);
  const { items, error, more, busy, reload } = usePages((before) => social.notices(before).then((r) => ({ items: r.notices, next: r.next })), 'avisos');
  const seen = !!items;
  useEffect(() => { if (seen) void social.readNotices().then(load).catch(() => {}); }, [seen, load]);
  if (!items) return error ? <ListItem title={error} subtitle="Toque para tentar de novo" onPress={reload} /> : <Loading />;
  if (!items.length) return <Muted>Curtidas, comentários e seguidores aparecem aqui.</Muted>;
  return <>{items.map((n) => <ListItem key={n.id} left={n.actor ? <Avatar person={n.actor} size={44} /> : <Icon name="shield-checkmark-outline" size={26} color={colors.textMuted} />} title={n.actor ? `${n.actor.name} ${SAID[n.kind]}` : n.text ?? 'Aviso da moderação'} subtitle={ago(n.at)}
    right={n.read ? undefined : <Icon name="ellipse" size={10} color={colors.accent} />}
    onPress={() => router.push((n.postId ? `/post/${n.postId}` : n.clubId ? `/clube/${n.clubId}` : n.actor ? `/pessoa/${n.actor.handle}` : '/denuncias') as never)} />)}
    {more ? <Button title="Ver mais" variant="outline" small loading={busy} onPress={more} style={{ marginTop: 14 }} /> : null}</>;
}
