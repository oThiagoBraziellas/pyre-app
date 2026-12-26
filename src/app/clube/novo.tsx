import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { social } from '@/integration/social';
import { Button, Field, Gap, Muted, Screen, TopBar, Txt } from '@/ui/components';
import { goBack } from '@/ui/nav';
import { ClubArt, Inside } from '@/ui/social';
import { pickPhoto, type Picked } from '@/ui/social/photo';
import { useSocial, uuid, why } from '@/ui/social/state';
import { colors, radius } from '@/ui/theme';

export default function NovoClube() {
  return <Screen><TopBar title="Criar clube" onBack={() => goBack('/comunidade' as never)} /><Inside><Form /></Inside></Screen>;
}
function Form() {
  const id = useRef(uuid());
  const [name, setName] = useState(''); const [about, setAbout] = useState(''); const [city, setCity] = useState('');
  const [photo, setPhoto] = useState<Picked | null>(null);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const pick = async () => { setErr(''); try { const p = await pickPhoto('galeria'); if (p) setPhoto(p); } catch (e) { setErr(why(e)); } };
  const save = async () => {
    setBusy(true); setErr('');
    try { const { club } = await social.createClub({ id: id.current, name: name.trim(), about: about.trim(), ...(city.trim() ? { city: city.trim() } : null), ...(photo ? { photo: { base64: photo.base64 } } : null) }); useSocial.getState().bump(); router.replace(`/clube/${club.id}` as never); }
    catch (e) { setErr(why(e)); } finally { setBusy(false); }
  };
  return <>
    <View style={{ borderRadius: radius.lg, overflow: 'hidden' }}>{photo ? <Image source={photo.uri} contentFit="cover" style={{ width: '100%', height: 180 }} accessibilityLabel="Capa escolhida" /> : <ClubArt club={{ name: name || 'P', photo: null }} width="100%" height={180} />}</View>
    <Button title={photo ? 'Trocar capa' : 'Escolher capa'} icon="image-outline" variant="ghost" small style={{ marginTop: 10 }} onPress={pick} /><Gap h={16} />
    <Muted size={13}>Nome do clube</Muted><Field label="Nome do clube" value={name} onChangeText={setName} words maxLength={40} /><Gap />
    <Muted size={13}>Para quem é</Muted><Field label="Para quem é o clube" value={about} onChangeText={setAbout} multiline maxLength={200} placeholder="Corrida leve aos sábados, todo ritmo" /><Gap />
    <Muted size={13}>Cidade, se for presencial</Muted><Field label="Cidade" value={city} onChangeText={setCity} words maxLength={40} />
    {err ? <Txt accessibilityRole="alert" color={colors.danger} style={{ marginTop: 12 }}>{err}</Txt> : null}
    <Gap h={20} /><Button title="Criar clube" disabled={name.trim().length < 3} loading={busy} onPress={save} />
    <Muted size={13} center style={{ marginTop: 10 }}>Qualquer pessoa do PYRE pode achar e entrar.</Muted>
  </>;
}
