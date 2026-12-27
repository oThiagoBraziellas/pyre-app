import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { social, type Person } from '@/integration/social';
import { useStore } from '@/state/store';
import { Button, Field, Gap, Icon, Muted, Row, Screen, Section, Sheet, TopBar, Txt } from '@/ui/components';
import { goBack } from '@/ui/nav';
import { Avatar, Inside } from '@/ui/social';
import { pickPhoto, type Picked } from '@/ui/social/photo';
import { useRemote, useSocial, why } from '@/ui/social/state';
import { colors, radius } from '@/ui/theme';

const slug = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9_.]+/g, '').slice(0, 24);

/** Criar ou mudar o perfil social. Ninguém aparece para os outros antes de passar por aqui. */
export default function PerfilSocial() {
  const { me, status } = useSocial();
  // Quem abre direto pelo link espera saber se já tem perfil antes de ver o formulário vazio.
  return <Screen><TopBar title={me ? 'Perfil social' : 'Seu perfil'} note={me ? undefined : 'É assim que os outros veem você'} onBack={() => goBack('/comunidade' as never)} />
    {status === 'dentro' || status === 'fora' ? <Form key={me?.handle ?? 'novo'} /> : <Inside>{null}</Inside>}</Screen>;
}

function Form() {
  const { me, setMe, bump } = useSocial();
  const own = useStore((s) => s.data.profile.me?.name ?? '');
  const toast = useStore((s) => s.showToast);
  const [name, setName] = useState(me?.name ?? own.split(' ')[0]);
  const [handle, setHandle] = useState(me?.handle ?? slug(own));
  const [bio, setBio] = useState(me?.bio ?? '');
  const [photo, setPhoto] = useState<Picked | null | undefined>(undefined);
  const [accept, setAccept] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [leaving, setLeaving] = useState(false);
  const pick = async () => { setErr(''); try { const p = await pickPhoto('galeria', 512); if (p) setPhoto(p); } catch (e) { setErr(why(e)); } };
  const save = async () => {
    if (!name.trim()) return setErr('Escreva um nome.');
    if (!/^[a-z0-9_.]{3,24}$/.test(handle)) return setErr('O @ precisa de 3 a 24 letras, números, ponto ou traço baixo.');
    if (!me && !accept) return setErr('Marque que entendeu como a comunidade funciona.');
    setBusy(true); setErr('');
    try {
      const r = await social.saveMe({ handle, name: name.trim(), bio: bio.trim(), ...(photo === undefined ? null : { avatar: photo && { base64: photo.base64 } }), ...(me ? null : { accept: true as const }) });
      setMe(r.profile); bump(); toast(me ? 'Perfil salvo.' : 'Perfil criado.');
      goBack('/comunidade' as never);
    } catch (e) { setErr(why(e)); } finally { setBusy(false); }
  };
  const leave = async () => { setBusy(true); try { await social.leave(); setLeaving(false); setMe(null); bump(); toast('Seu perfil social foi apagado.'); router.replace('/comunidade' as never); } catch (e) { toast(why(e)); } finally { setBusy(false); } };
  const shown = photo ? { name, avatar: null } : { name: name || 'P', avatar: photo === null ? null : me?.avatar ?? null };
  return <>
    <Row style={{ gap: 18, marginBottom: 18 }}><Avatar person={shown} uri={photo?.uri} size={92} />
      <View style={{ gap: 8 }}><Button title={shown.avatar || photo ? 'Trocar foto' : 'Escolher foto'} icon="image-outline" variant="ghost" small onPress={pick} />
        {shown.avatar || photo ? <Button title="Tirar foto do perfil" variant="outline" plain small onPress={() => setPhoto(null)} /> : null}</View></Row>
    <Muted size={13}>Nome</Muted><Field label="Nome" value={name} onChangeText={setName} words maxLength={40} /><Gap />
    <Muted size={13}>@ do perfil</Muted><Field label="Identificador do perfil" value={handle} onChangeText={(t) => setHandle(slug(t))} maxLength={24} /><Gap />
    <Muted size={13}>Sobre você</Muted><Field label="Sobre você" value={bio} onChangeText={setBio} multiline maxLength={160} placeholder="O que você treina, onde, por quê" /><Gap />
    {!me ? <Pressable accessibilityRole="checkbox" aria-checked={accept} onPress={() => setAccept(!accept)} style={{ flexDirection: 'row', gap: 12, minHeight: 44, paddingVertical: 8 }}>
      <View style={{ width: 24, height: 24, borderRadius: radius.sm, borderWidth: 2, borderColor: accept ? colors.accent : colors.borderStrong, backgroundColor: accept ? colors.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{accept ? <Icon name="checkmark" size={16} /> : null}</View>
      <Txt size={14} style={{ flex: 1 }}>Entendi que meu nome, foto, @ e o que eu publicar ficam visíveis para outras pessoas do PYRE. Meus treinos, refeições, peso e sono continuam privados.</Txt></Pressable> : null}
    {err ? <Txt accessibilityRole="alert" color={colors.danger} style={{ marginVertical: 10 }}>{err}</Txt> : null}
    <Gap /><Button title={me ? 'Salvar' : 'Criar perfil'} loading={busy && !leaving} onPress={save} />
    {me ? <><Blocked /><Section title="Sair da comunidade" /><Muted size={14}>Apaga seu perfil social, publicações, comentários e conversas. Seus treinos e registros ficam.</Muted><Gap />
      <Button title="Apagar meu perfil social" variant="danger" onPress={() => setLeaving(true)} /></> : null}
    <Sheet visible={leaving} onClose={() => setLeaving(false)}><Txt size={20} weight="semibold">Apagar seu perfil social?</Txt><Muted>Não dá para desfazer.</Muted><Gap />
      <Button title="Cancelar" variant="light" onPress={() => setLeaving(false)} /><Gap h={10} /><Button title="Apagar" variant="danger" loading={busy} onPress={leave} /></Sheet>
  </>;
}

function Blocked() {
  const toast = useStore((s) => s.showToast);
  const { data, reload } = useRemote(() => social.blocked(), 'bloqueados');
  if (!data?.people.length) return null;
  const free = async (p: Person) => { try { await social.block(p.handle, false); useSocial.getState().bump(); await reload(); } catch (e) { toast(why(e)); } };
  return <><Section title="Pessoas bloqueadas" />{data.people.map((p) => <Row key={p.handle} style={{ gap: 12, minHeight: 60 }}><Avatar person={p} size={40} /><Txt weight="medium" style={{ flex: 1 }}>{p.name}</Txt><Button title="Desbloquear" variant="ghost" small onPress={() => free(p)} /></Row>)}</>;
}
