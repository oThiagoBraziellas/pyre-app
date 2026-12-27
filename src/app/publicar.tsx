import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { social, type Audience, type PostKind } from '@/integration/social';
import { useStore } from '@/state/store';
import { Button, Chip, Field, Gap, Muted, Row, Screen, Section, Toggle, TopBar, Txt } from '@/ui/components';
import { goBack } from '@/ui/nav';
import { Palco } from '@/ui/Palco';
import { Facts, Inside, KindChips, KINDS } from '@/ui/social';
import { factsOfToday } from '@/ui/social/facts';
import { pickPhoto, type Picked } from '@/ui/social/photo';
import { useRemote, useSocial, uuid, why } from '@/ui/social/state';
import { colors, radius } from '@/ui/theme';

export default function Publicar() {
  const params = useLocalSearchParams<{ kind?: string; club?: string }>();
  const start = params.kind && params.kind in KINDS ? params.kind as PostKind : factsOfToday('treino').length ? 'treino' : factsOfToday('corrida').length ? 'corrida' : 'livre';
  return <Screen><TopBar title="Publicar" onBack={() => goBack('/comunidade' as never)} /><Inside><Form start={start} clubId={params.club} /></Inside></Screen>;
}

function Form({ start, clubId }: { start: PostKind; clubId?: string }) {
  const toast = useStore((s) => s.showToast);
  const { bump } = useSocial();
  const id = useRef(uuid()); // tentar de novo não duplica
  const [kind, setKind] = useState(start);
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState<Picked | null>(null);
  const [show, setShow] = useState(false);
  const [to, setTo] = useState<Audience>(clubId ? 'clube' : 'seguidores');
  const [club, setClub] = useState(clubId);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const clubs = useRemote(() => social.clubs({ mine: true }), 'publicar').data?.clubs ?? [];
  const mine = factsOfToday(kind); const facts = show ? mine : [];
  const ready = (!!text.trim() || !!photo) && (to !== 'clube' || !!club);
  const pick = async (s: 'camera' | 'galeria') => { setErr(''); try { const p = await pickPhoto(s); if (p) setPhoto(p); } catch (e) { setErr(why(e)); } };
  const send = async () => {
    if (busy || !ready) return;
    setBusy(true); setErr('');
    try {
      await social.publish({ id: id.current, kind, text: text.trim(), facts, audience: to, ...(to === 'clube' ? { clubId: club } : null), ...(photo ? { photo: { base64: photo.base64 } } : null) });
      bump(); toast('Publicado.');
      if (to === 'clube') router.replace(`/clube/${club}` as never); else router.replace('/comunidade' as never);
    } catch (e) { setErr(why(e)); } finally { setBusy(false); }
  };
  return <>
    {photo ? <View><Image source={photo.uri} contentFit="cover" accessibilityLabel="Foto escolhida" style={{ width: '100%', aspectRatio: Math.min(1.6, Math.max(0.8, photo.ratio)), borderRadius: radius.lg }} />
      <Row style={{ gap: 10, marginTop: 10 }}><Button title="Trocar" variant="ghost" small flex onPress={() => pick('galeria')} /><Button title="Tirar" variant="outline" small flex onPress={() => setPhoto(null)} /></Row></View>
      : <Palco move={KINDS[kind].art} title={KINDS[kind].label} art={140} bottom={<>{facts.length ? <View style={{ marginTop: 10 }}><Facts facts={facts} color={colors.onPrimary} /></View> : null}
        <Row style={{ gap: 10, marginTop: 14 }}><Button title="Câmera" icon="camera" variant="light" small flex onPress={() => pick('camera')} /><Button title="Galeria" icon="image" variant="dark" small flex onPress={() => pick('galeria')} /></Row></>} />}
    <Gap h={16} />
    <Row style={{ flexWrap: 'wrap', gap: 8 }}><KindChips value={kind} onChange={(k) => { setKind(k ?? 'livre'); setShow(false); }} /></Row>
    <Gap h={14} />
    <Field label="Texto da publicação" placeholder="Conte como foi" value={text} onChangeText={setText} multiline maxLength={1000} />
    {mine.length ? <><Row style={{ minHeight: 60, gap: 12, marginTop: 8 }}><View style={{ flex: 1 }}><Txt weight="medium">Mostrar meus números de hoje</Txt><Muted size={13} num>{mine.map((f) => `${f.value} ${f.label}`).join(' · ')}</Muted></View><Toggle label="Mostrar meus números de hoje" value={show} onChange={setShow} /></Row></> : null}
    <Section title="Quem vê" />
    <Row style={{ flexWrap: 'wrap', gap: 8 }}><Chip label="Todos no PYRE" active={to === 'todos'} onPress={() => setTo('todos')} /><Chip label="Meus seguidores" active={to === 'seguidores'} onPress={() => setTo('seguidores')} />
      {clubs.map((c) => <Chip key={c.id} label={c.name} active={to === 'clube' && club === c.id} onPress={() => { setTo('clube'); setClub(c.id); }} />)}</Row>
    {err ? <Txt accessibilityRole="alert" color={colors.danger} style={{ marginTop: 12 }}>{err}</Txt> : null}
    <Gap h={14} />
    <Muted accessibilityLiveRegion="polite">{to === 'todos' ? 'Visível para todos no Pyre' : to === 'seguidores' ? 'Visível para seus seguidores' : 'Visível no clube selecionado'}{facts.length ? ' · inclui seus números de hoje' : ''}</Muted>
    <Gap h={12} /><Button title="Publicar" loading={busy} disabled={!ready} onPress={send} />
  </>;
}
