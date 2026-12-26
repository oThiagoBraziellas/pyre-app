import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { disablePush, enablePush, push, pushState, type PushKind, type PushState } from '@/integration/push';
import type { ModuleKey, Settings } from '@/state/models';
import { sendReminders } from '@/state/reminders';
import { useStore } from '@/state/store';
import { hm } from '@/state/time';
import { Button, Muted, Row, Screen, Section, Toggle, TopBar, Txt } from '@/ui/components';
import { goBack } from '@/ui/nav';
import { Palco } from '@/ui/Palco';
import { useSocial, why } from '@/ui/social/state';
import { colors } from '@/ui/theme';

type Reminder = keyof NonNullable<Settings['reminders']>;
const KINDS: [PushKind, string, string][] = [['mensagem', 'Mensagens', 'Mostra quem escreveu, nunca o texto'], ['comentario', 'Comentários', 'Nas suas publicações'], ['curtida', 'Curtidas', 'No máximo uma por hora em cada publicação'], ['seguidor', 'Novos seguidores', ''], ['clube', 'Clubes', 'Quando alguém entra no seu clube']];

const Line = ({ label, note, value, onChange }: { label: string; note?: string; value: boolean; onChange: (v: boolean) => void }) => (
  <Row style={{ gap: 14, paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.border }}>
    <View style={{ flex: 1 }}><Txt>{label}</Txt>{note ? <Muted size={13}>{note}</Muted> : null}</View>
    <Toggle label={label} value={value} onChange={onChange} />
  </Row>
);

const TEXT: Record<PushState, [string, string]> = {
  nativo: ['Lembretes no aparelho', 'Chegam na hora, mesmo sem internet.'],
  ligado: ['Avisos ligados', 'Chegam neste aparelho com o app fechado.'],
  desligado: ['Ligue os avisos', 'Mensagens e lembretes chegam com o app fechado.'],
  negado: ['Avisos bloqueados', 'Libere as notificações do PYRE nos ajustes do navegador.'],
  instalar: ['Instale o PYRE', 'No iPhone, toque em Compartilhar e em Adicionar à Tela de Início. Depois abra por lá e ligue os avisos.'],
  'sem-suporte': ['Navegador sem avisos', 'Abra o PYRE no Chrome, Edge, Firefox ou Safari atual.'],
};

export default function Notificacoes() {
  const settings = useStore((s) => s.data.settings.main);
  const training = useStore((s) => s.data.profile.me?.trainingDays?.length ?? 0);
  const studyMin = useStore((s) => s.data.profile.me?.studyTimeMin ?? 1200);
  const put = useStore((s) => s.put);
  const toast = useStore((s) => s.showToast);
  const inside = useSocial((s) => s.status === 'dentro');
  const [state, setState] = useState<PushState | null>(null);
  const [off, setOff] = useState<PushKind[] | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => { void pushState().then((s) => { setState(s); if (s === 'ligado') push.status().then((r) => setOff(r.off)).catch(() => {}); }); }, []);
  useFocusEffect(load);
  if (!settings) return null;

  const run = async (f: () => Promise<unknown>, done?: string) => {
    if (busy) return;
    setBusy(true);
    try { await f(); if (done) toast(done); } catch (e) { toast(why(e)); } finally { setBusy(false); load(); }
  };
  const turnOn = () => run(async () => { if (await enablePush() === 'ligado') { await sendReminders(); toast('Avisos ligados neste aparelho.'); } });
  const test = () => run(async () => { const { sent } = await push.test(); toast(sent ? 'Enviado. Deve chegar em alguns segundos.' : 'Não chegou a nenhum aparelho. Desligue e ligue de novo.'); });
  const remind = (k: Reminder, v: boolean) => put('settings', { ...settings, reminders: { ...settings.reminders, [k]: v } });
  const kind = async (k: PushKind, v: boolean) => {
    const before = off ?? []; const next = v ? before.filter((x) => x !== k) : [...before, k];
    setOff(next);
    try { await push.prefs(next); } catch (e) { setOff(before); toast(why(e)); }
  };
  const list: [Reminder, string, string, ModuleKey][] = [
    ['treino', 'Treinar', training ? `Às ${hm((settings.training.start - 30 + 1440) % 1440)}, nos seus dias de treino` : 'Escolha seus dias de treino primeiro', 'treino'],
    ['sono', 'Desacelerar', `Às ${hm((settings.bedtimeMin - 45 + 1440) % 1440)}`, 'sono'], ['estudo', 'Estudar', `Às ${hm(studyMin)}`, 'estudos'], ['agua', 'Beber água', 'Às 10h, 14h e 17h', 'dieta']];
  const live = state === 'ligado' || state === 'nativo';
  return <Screen>
    <TopBar title="Notificações" onBack={() => goBack()} />
    {state ? <Palco move="celular" title={TEXT[state][0]} note={TEXT[state][1]} art={150}
      bottom={state === 'desligado' ? <Button title="Ligar avisos" variant="light" loading={busy} onPress={turnOn} style={{ marginTop: 12 }} />
        : state === 'ligado' ? <Row style={{ gap: 10, marginTop: 12 }}><Button title="Testar" variant="light" small flex loading={busy} onPress={test} /><Button title="Desligar" variant="light" small flex disabled={busy} onPress={() => run(disablePush, 'Avisos desligados neste aparelho.')} /></Row> : undefined} /> : null}
    {live ? <><Section title="Lembretes" />
      {list.filter(([, , , m]) => settings.modules[m]).map(([k, label, note]) => <Line key={k} label={label} note={note} value={!!settings.reminders?.[k]} onChange={(v) => void remind(k, v)} />)}</> : null}
    {state === 'ligado' && inside && off ? <><Section title="Comunidade" />
      {KINDS.map(([k, label, note]) => <Line key={k} label={label} note={note} value={!off.includes(k)} onChange={(v) => void kind(k, v)} />)}</> : null}
  </Screen>;
}
