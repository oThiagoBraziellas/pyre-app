import React, { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { mediaUrl, social, type Club, type Fact, type Person, type Post, type PostKind, type ReportTarget } from '@/integration/social';
import { useStore } from '@/state/store';
import { Button, Card, Chip, Gap, Icon, IconButton, Muted, Press, Row, Sheet, Txt, type IconName } from '../components';
import type { ArtKey } from '../figure';
import { PyreEmpty } from '../mascot';
import { Palco } from '../Palco';
import { colors, radius } from '../theme';
import { useSocial, why } from './state';

export const KINDS: Record<PostKind, { label: string; icon: IconName; art: ArtKey }> = {
  treino: { label: 'Treino', icon: 'barbell', art: 'agachamento' }, corrida: { label: 'Corrida', icon: 'walk', art: 'corrida' },
  refeicao: { label: 'Refeição', icon: 'restaurant', art: 'comer' }, estudo: { label: 'Estudo', icon: 'book', art: 'ler' },
  sono: { label: 'Sono', icon: 'moon', art: 'dormir' }, livre: { label: 'Livre', icon: 'chatbubble', art: 'vencer' },
};

export function ago(at: number, now = Date.now()) {
  const min = Math.floor((now - at) / 60000);
  if (min < 1) return 'agora';
  if (min < 60) return `${min} min`;
  if (min < 1440) return `${Math.floor(min / 60)} h`;
  if (min < 10080) return `${Math.floor(min / 1440)} d`;
  return new Date(at).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
}

export function Avatar({ person, size = 44, uri }: { person: Pick<Person, 'name' | 'avatar'>; size?: number; uri?: string }) {
  const src = uri ?? (person.avatar ? mediaUrl(person.avatar) : null);
  const shape = { width: size, height: size, borderRadius: size / 2 };
  return src ? <Image source={src} style={{ ...shape, backgroundColor: colors.surface3 }} contentFit="cover" accessibilityLabel={`Foto de ${person.name}`} />
    : <View aria-hidden style={{ ...shape, backgroundColor: colors.surface3, alignItems: 'center', justifyContent: 'center' }}><Txt size={size * 0.44} weight="display">{person.name.trim().slice(0, 1).toUpperCase()}</Txt></View>;
}
export const openPerson = (p: Person) => router.push(`/pessoa/${p.handle}` as never);

export const Loading = () => <View accessibilityLabel="Carregando" style={{ paddingVertical: 36 }}><ActivityIndicator color={colors.textMuted} /></View>;
export const Retry = ({ error, onRetry }: { error: string; onRetry: () => void }) => <PyreEmpty move="esperar" action="Tentar de novo" onAction={onRetry}>{error}</PyreEmpty>;

/** Números de verdade que a pessoa escolheu mostrar. */
export function Facts({ facts, color = colors.text }: { facts: Fact[]; color?: string }) {
  if (!facts.length) return null;
  return <Row style={{ flexWrap: 'wrap', columnGap: 22, rowGap: 8 }}>{facts.map((f) => <View key={f.label} style={{ flexShrink: 1 }}><Txt size={24} weight="display" num color={color}>{f.value}</Txt><Txt size={12} weight="medium" color={color === colors.text ? colors.textMuted : color}>{f.label}</Txt></View>)}</Row>;
}

const REASONS = ['Ofensa ou assédio', 'Nudez ou violência', 'Conselho perigoso', 'Propaganda ou golpe'];
/** Denunciar e bloquear: sempre a dois toques, em tudo que outra pessoa escreve. */
export function SafetySheet({ visible, onClose, target, id, person, onHidden }: { visible: boolean; onClose: () => void; target: ReportTarget; id: string; person?: Person; onHidden?: () => void }) {
  const toast = useStore((s) => s.showToast);
  const [step, setStep] = useState<'menu' | 'motivo'>('menu');
  const [busy, setBusy] = useState(false);
  const close = () => { setStep('menu'); onClose(); };
  const run = async (f: () => Promise<unknown>, done: string) => { setBusy(true); try { await f(); toast(done); close(); onHidden?.(); } catch (e) { toast(why(e)); } finally { setBusy(false); } };
  return <Sheet visible={visible} onClose={close}>
    {step === 'menu' ? <View style={{ gap: 10 }}>
      <Button title="Denunciar" icon="flag-outline" variant="ghost" onPress={() => setStep('motivo')} />
      {person ? <Button title={`Bloquear ${person.name}`} icon="ban-outline" variant="danger" loading={busy} onPress={() => run(async () => { await social.block(person.handle, true); useSocial.getState().bump(); }, `Você e ${person.name} não se veem mais.`)} /> : null}
      <Button title="Cancelar" variant="outline" plain onPress={close} />
    </View> : <View style={{ gap: 10 }}>
      <Txt size={19} weight="semibold">O que aconteceu?</Txt><Muted size={14}>Quem publicou não fica sabendo de você.</Muted>
      {REASONS.map((r) => <Button key={r} title={r} variant="ghost" disabled={busy} onPress={() => run(() => social.report(target, id, r), 'Denúncia enviada. Obrigado por avisar.')} />)}
    </View>}
  </Sheet>;
}

/** Publicação. Sem foto, vira um cartão azul com a figura do que foi feito. */
export function PostCard({ post, onChange, onRemove, open = true }: { post: Post; onChange: (p: Post) => void; onRemove: () => void; open?: boolean }) {
  const toast = useStore((s) => s.showToast);
  const [menu, setMenu] = useState(false);
  const [liking, setLiking] = useState(false);
  const kind = KINDS[post.kind];
  const like = async () => {
    if (liking) return;
    const iLike = !post.iLike;
    setLiking(true); onChange({ ...post, iLike, likes: post.likes + (iLike ? 1 : -1) });
    try { onChange({ ...post, ...await social.like(post.id, iLike) }); } catch (e) { onChange(post); toast(why(e)); } finally { setLiking(false); }
  };
  const remove = async () => { try { await social.removePost(post.id); setMenu(false); onRemove(); useSocial.getState().bump(); toast('Publicação apagada.'); } catch (e) { toast(why(e)); } };
  const go = open ? () => router.push(`/post/${post.id}` as never) : undefined;
  return <View style={{ paddingVertical: 16, borderBottomWidth: 1, borderColor: colors.border }}>
    <Row style={{ gap: 12 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Abrir perfil de ${post.author.name}`} onPress={() => openPerson(post.author)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 }}>
        <Avatar person={post.author} />
        <View style={{ flex: 1 }}><Txt weight="semibold" numberOfLines={1}>{post.author.name}</Txt>
          <Muted size={13} numberOfLines={1}>{[kind.label, post.club?.name, ago(post.at)].filter(Boolean).join(' · ')}</Muted></View>
      </Pressable>
      <IconButton name="ellipsis-horizontal" label="Opções da publicação" color={colors.textMuted} onPress={() => setMenu(true)} />
    </Row>
    {post.photo ? <Pressable onPress={go} disabled={!go} accessibilityRole={go ? 'button' : undefined} accessibilityLabel={`Foto de ${post.author.name}${post.text ? `: ${post.text}` : ''}`} style={{ marginTop: 12 }}>
      <Image source={mediaUrl(post.photo)} contentFit="cover" transition={150} style={{ width: '100%', aspectRatio: Math.min(1.6, Math.max(0.8, post.photoRatio ?? 1)), borderRadius: radius.lg, backgroundColor: colors.surface }} />
    </Pressable> : post.facts.length ? <View style={{ marginTop: 12 }}><Palco move={kind.art} title={kind.label} art={132} bottom={<View style={{ marginTop: 10 }}><Facts facts={post.facts} color={colors.onPrimary} /></View>} /></View> : null}
    {post.text ? <Txt size={post.photo || post.facts.length ? 16 : 19} style={{ marginTop: 12 }} onPress={go}>{post.text}</Txt> : null}
    {post.photo && post.facts.length ? <View style={{ marginTop: 12 }}><Facts facts={post.facts} /></View> : null}
    <Row style={{ gap: 18, marginTop: 6, marginLeft: -6 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${post.iLike ? 'Descurtir' : 'Curtir'}, ${post.likes} ${post.likes === 1 ? 'curtida' : 'curtidas'}`} aria-pressed={post.iLike} onPress={like} style={act}><Icon name={post.iLike ? 'heart' : 'heart-outline'} size={24} color={post.iLike ? colors.accent : colors.text} /><Txt weight="medium" num>{post.likes}</Txt></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`Comentários, ${post.comments}`} disabled={!go} onPress={go} style={act}><Icon name="chatbubble-outline" size={22} /><Txt weight="medium" num>{post.comments}</Txt></Pressable>
      {post.audience !== 'todos' ? <Muted size={13} style={{ marginLeft: 'auto' }}>{post.audience === 'clube' ? 'Só o clube' : 'Só seguidores'}</Muted> : null}
    </Row>
    {post.mine ? <Sheet visible={menu} onClose={() => setMenu(false)}><Txt size={19} weight="semibold">Sua publicação</Txt><Gap /><Button title="Apagar publicação" icon="trash-outline" variant="danger" onPress={remove} /><Gap h={8} /><Button title="Cancelar" variant="outline" plain onPress={() => setMenu(false)} /></Sheet>
      : <SafetySheet visible={menu} onClose={() => setMenu(false)} target="post" id={post.id} person={post.author} onHidden={onRemove} />}
  </View>;
}
const act = { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44, minWidth: 52, paddingHorizontal: 6 } as const;

export function ClubCard({ club, onPress }: { club: Club; onPress?: () => void }) {
  return <Press accessibilityRole="button" accessibilityLabel={`Clube ${club.name}`} onPress={onPress ?? (() => router.push(`/clube/${club.id}` as never))}>
    <Card style={{ padding: 0, overflow: 'hidden' }}><Row style={{ alignItems: 'stretch', minHeight: 96 }}>
      <ClubArt club={club} width={96} />
      <View style={{ flex: 1, padding: 14, justifyContent: 'center' }}><Txt size={21} weight="display" numberOfLines={2}>{club.name}</Txt>
        <Muted size={13} num numberOfLines={1}>{club.members} {club.members === 1 ? 'pessoa' : 'pessoas'}{club.city ? ` · ${club.city}` : ''}</Muted></View>
      {club.iAmIn ? <View style={{ justifyContent: 'center', paddingRight: 14 }}><Icon name="checkmark-circle" color={colors.accent} size={22} /></View> : null}
    </Row></Card>
  </Press>;
}
export function ClubArt({ club, width, height }: { club: Pick<Club, 'name' | 'photo'>; width: number | `${number}%`; height?: number }) {
  return club.photo ? <Image source={mediaUrl(club.photo)} contentFit="cover" style={{ width, height, backgroundColor: colors.surface3 }} accessibilityLabel={`Capa do clube ${club.name}`} />
    : <View aria-hidden style={{ width, height, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}><Txt size={44} weight="display" color={colors.onPrimary}>{club.name.slice(0, 1).toUpperCase()}</Txt></View>;
}

export const KindChips = ({ value, onChange, all }: { value: PostKind | null; onChange: (k: PostKind | null) => void; all?: boolean }) => <>
  {all ? <Chip label="Tudo" active={!value} onPress={() => onChange(null)} /> : null}
  {(Object.keys(KINDS) as PostKind[]).map((k) => <Chip key={k} label={KINDS[k].label} active={value === k} onPress={() => onChange(k)} />)}
</>;

/** Publicações com os quatro estados: carregando, erro, vazio e lista. */
export function Posts({ pages, empty }: { pages: { items?: Post[]; error?: string; reload: () => void; more?: () => void; busy: boolean; edit: (f: (x: Post[]) => Post[]) => void }; empty: React.ReactNode }) {
  const { items, error, reload, more, busy, edit } = pages;
  if (!items) return error ? <Retry error={error} onRetry={reload} /> : <Loading />;
  return <>{items.length ? items.map((p) => <PostCard key={p.id} post={p} onChange={(n) => edit((l) => l.map((x) => x.id === n.id ? n : x))} onRemove={() => edit((l) => l.filter((x) => x.id !== p.id))} />) : empty}
    {more ? <Button title="Ver mais" variant="outline" small loading={busy} onPress={more} style={{ marginTop: 16 }} /> : null}</>;
}

/** Entrar é escolha: sem perfil social ninguém vê a pessoa. */
export function Join({ title = 'Treine com mais gente' }: { title?: string }) {
  return <View><Palco move="corrida" title={title} art={160} note="Só aparece o que você publicar."
    bottom={<Button title="Criar meu perfil" variant="light" style={{ marginTop: 12 }} onPress={() => router.push('/perfil-social' as never)} />} /></View>;
}
/** Mostra o conteúdo só para quem já entrou; para os outros, o convite ou o erro. */
export function Inside({ children, title }: { children: React.ReactNode; title?: string }) {
  const { status, error, load } = useSocial();
  return status === 'dentro' ? <>{children}</> : status === 'fora' ? <Join title={title} /> : status === 'erro' ? <Retry error={error} onRetry={load} /> : <Loading />;
}
