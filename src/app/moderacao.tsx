import React, { useState } from 'react';
import { Redirect, router } from 'expo-router';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { mediaUrl, social, type Case, type Decision } from '@/integration/social';
import { useStore } from '@/state/store';
import { Button, Chip, Field, Gap, ListItem, Muted, Row, Screen, Sheet, TopBar, Txt } from '@/ui/components';
import { PyreEmpty } from '@/ui/mascot';
import { goBack } from '@/ui/nav';
import { ago, Avatar, Loading, Retry } from '@/ui/social';
import { usePages, useSocial, why } from '@/ui/social/state';
import { colors } from '@/ui/theme';
import { WHAT } from './denuncias';

type Item = Case & { id: string };
type Pick = { item: Item; action: Decision };
const LABEL: Record<Decision, string> = { manter: 'Manter no ar', remover: 'Remover', suspender: 'Suspender' };

export default function Moderacao() {
  const { moderator, status, load } = useSocial();
  const toast = useStore((s) => s.showToast);
  const [tab, setTab] = useState<'aberta' | 'decidida'>('aberta');
  const { items, error, reload, more, busy, edit } = usePages<Item>((before) => social.cases(tab, before).then((r) => ({ items: r.items.map((c) => ({ ...c, id: `${c.target}:${c.targetId}` })), next: r.next })), tab, moderator);
  const [pick, setPick] = useState<Pick | null>(null);
  const [note, setNote] = useState(''); const [days, setDays] = useState<1 | 7 | 30>(7); const [saving, setSaving] = useState(false);
  if (status === 'carregando') return <Screen><Loading /></Screen>;
  if (!moderator) return <Redirect href="/comunidade" />;
  const close = () => { setPick(null); setNote(''); setDays(7); };
  const decide = async () => {
    if (!pick) return;
    setSaving(true);
    try {
      await social.decide({ target: pick.item.target, targetId: pick.item.targetId, action: pick.action, note: note.trim(), ...(pick.action === 'suspender' ? { days } : null) });
      edit((l) => l.filter((x) => x.id !== pick.item.id)); close(); toast('Decisão registrada. Quem denunciou foi avisado.'); void load();
    } catch (e) { toast(why(e)); } finally { setSaving(false); }
  };
  return <Screen>
    <TopBar title="Moderação" onBack={() => goBack()} />
    <Row style={{ gap: 8, marginBottom: 8 }}><Chip label="Abertas" active={tab === 'aberta'} onPress={() => setTab('aberta')} /><Chip label="Decididas" active={tab === 'decidida'} onPress={() => setTab('decidida')} /></Row>
    {!items ? error ? <Retry error={error} onRetry={reload} /> : <Loading /> : !items.length ? <PyreEmpty>{tab === 'aberta' ? 'Nenhuma denúncia esperando.' : 'Nenhuma decisão ainda.'}</PyreEmpty>
      : items.map((c) => <View key={c.id} style={{ paddingVertical: 16, borderBottomWidth: 1, borderColor: colors.border }}>
        <Row style={{ gap: 12 }}><Txt weight="semibold" style={{ flex: 1 }}>{WHAT[c.target]}{c.clubName ? ` · ${c.clubName}` : ''}</Txt><Muted size={13}>{tab === 'decidida' ? c.hidden ? 'Medida tomada' : 'Mantida' : c.hidden ? 'Já fora do ar' : 'No ar'}</Muted></Row>
        <Muted size={13} style={{ marginTop: 3 }}>{c.reports > 1 ? `${c.reports} denúncias · ` : ''}{c.reasons.join(', ')}{c.reasons.length ? ' · ' : ''}{ago(c.firstAt)}</Muted>
        {c.person ? <ListItem left={<Avatar person={c.person} size={40} />} title={c.person.name} subtitle={`@${c.person.handle}`} onPress={() => router.push(`/pessoa/${c.person!.handle}` as never)} /> : null}
        {c.text ? <Txt style={{ marginTop: 8 }}>{c.text}</Txt> : null}
        {c.photo ? <Image source={mediaUrl(c.photo)} contentFit="contain" accessibilityLabel="Foto denunciada" style={{ width: '100%', aspectRatio: 1, marginTop: 10, backgroundColor: colors.surface }} /> : null}
        {tab === 'aberta' ? <Row style={{ gap: 8, marginTop: 14 }}>
          <Button title={c.target === 'contestacao' ? 'Tirar suspensão' : 'Manter'} variant="outline" small flex onPress={() => setPick({ item: c, action: 'manter' })} />
          {c.target !== 'pessoa' ? <Button title={c.target === 'contestacao' ? 'Confirmar' : 'Remover'} variant="ghost" small flex onPress={() => setPick({ item: c, action: 'remover' })} /> : null}
          {c.person && c.target !== 'contestacao' ? <Button title="Suspender" variant="danger" small flex onPress={() => setPick({ item: c, action: 'suspender' })} /> : null}
        </Row> : null}
      </View>)}
    {more ? <Button title="Ver mais" variant="outline" small loading={busy} onPress={more} style={{ marginTop: 16 }} /> : null}
    <Sheet visible={!!pick} onClose={close}>{pick ? <>
      <Txt size={20} weight="semibold">{pick.item.target === 'contestacao' ? pick.action === 'manter' ? 'Tirar a suspensão' : 'Confirmar a suspensão' : LABEL[pick.action]}</Txt>
      {pick.action === 'suspender' ? <><Gap h={12} /><Row style={{ gap: 8 }}>{([1, 7, 30] as const).map((d) => <Chip key={d} label={d === 1 ? '1 dia' : `${d} dias`} active={days === d} onPress={() => setDays(d)} />)}</Row></> : null}
      <Gap h={12} /><Field label="Motivo" value={note} onChangeText={setNote} placeholder={pick.action === 'manter' ? 'Opcional. Quem denunciou lê isto.' : 'A pessoa e quem denunciou leem isto.'} multiline maxLength={300} />
      <Gap h={14} /><Button title="Confirmar" variant={pick.action === 'manter' ? 'light' : 'danger'} loading={saving} disabled={pick.action !== 'manter' && note.trim().length < 5} onPress={decide} />
    </> : null}</Sheet>
  </Screen>;
}
