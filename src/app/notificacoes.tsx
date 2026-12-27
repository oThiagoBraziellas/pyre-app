import React, { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { disablePush, enablePush, push, pushState, type PushKind, type PushState } from '@/integration/push';
import { syncNow } from '@/integration/sync';
import type { ModuleKey, Settings } from '@/state/models';
import { savePrefs } from '@/state/prefs';
import { sendReminders } from '@/state/reminders';
import { useStore } from '@/state/store';
import { hm } from '@/state/time';
import { Button, Muted, Row, Screen, Section, TopBar, Txt } from '@/ui/components';
import { goBack } from '@/ui/nav';
import { Choices, EditSheet, SwitchRow, ValueRow } from '@/ui/settings';
import { useSocial, why } from '@/ui/social/state';
import { colors } from '@/ui/theme';

type Reminder = keyof NonNullable<Settings['reminders']>;
const KINDS: [PushKind, string, string][] = [['mensagem', 'Mensagens', 'Mostra quem escreveu, nunca o texto'], ['comentario', 'Comentários', 'Nas suas publicações'], ['curtida', 'Curtidas', 'No máximo uma por hora em cada publicação'], ['seguidor', 'Novos seguidores', ''], ['clube', 'Clubes', 'Quando alguém entra no seu clube']];
const LIMITS = [1, 2, 3, 4, 6, 8, 10];
const TEXT: Record<PushState, [string, string]> = {
  nativo: ['Lembretes neste aparelho', 'Chegam na hora, mesmo sem internet. A permissão fica nos ajustes do sistema.'],
  ligado: ['Ligadas neste aparelho', 'Chegam com o app fechado.'],
  desligado: ['Desligadas neste aparelho', 'Ligue para receber lembretes e mensagens com o app fechado.'],
  negado: ['Bloqueadas pelo navegador', 'Libere as notificações do PYRE nos ajustes do navegador e volte aqui.'],
  instalar: ['Instale o PYRE para receber', 'No iPhone, toque em Compartilhar e em Adicionar à Tela de Início. Depois abra por lá.'],
  'sem-suporte': ['Este navegador não recebe', 'Abra o PYRE no Chrome, Edge, Firefox ou Safari atual.'],
};

export default function Notificacoes() {
  const settings = useStore((s) => s.data.settings.main);
  const training = useStore((s) => s.data.profile.me?.trainingDays?.length ?? 0);
  const studyMin = useStore((s) => s.data.profile.me?.studyTimeMin ?? 1200);
  const toast = useStore((s) => s.showToast);
  const inside = useSocial((s) => s.status === 'dentro');
  const [state, setState] = useState<PushState | null>(null);
  const [off, setOff] = useState<PushKind[] | null>(null);
  const [failed, setFailed] = useState('');
  const [busy, setBusy] = useState(false);
  const [limit, setLimit] = useState<number | null>(null);
  const load = useCallback(() => { void pushState().then((s) => { setState(s); setFailed(''); if (s === 'ligado') push.status().then((r) => setOff(r.off)).catch((e) => setFailed(why(e))); }).catch(() => setState('sem-suporte')); }, []);
  useFocusEffect(load);
  if (!settings) return null;

  const run = async (f: () => Promise<unknown>, done?: string) => {
    if (busy) return;
    setBusy(true);
    try { await f(); if (done) toast(done); } catch (e) { toast(why(e)); } finally { setBusy(false); load(); }
  };
  const turnOn = () => run(async () => { if (await enablePush() === 'ligado') { await sendReminders(); toast('Notificações ligadas neste aparelho.'); } });
  const test = () => run(async () => { const { sent } = await push.test(); toast(sent ? 'Enviada. Deve chegar em alguns segundos.' : 'Não chegou a nenhum aparelho. Desligue e ligue de novo.'); });
  const remind = (k: Reminder, v: boolean) => savePrefs({ settings: { reminders: { ...settings.reminders, [k]: v } } });
  const kind = async (k: PushKind, v: boolean) => {
    const before = off ?? []; const next = v ? before.filter((x) => x !== k) : [...before, k];
    setOff(next);
    try { await push.prefs(next); } catch (e) { setOff(before); throw e; }
  };
  const list: [Reminder, string, string, ModuleKey][] = [
    ['treino', 'Treino', training ? `Às ${hm((settings.training.start - 30 + 1440) % 1440)}, nos seus dias de treino` : 'Escolha seus dias de treino em Minha rotina', 'treino'],
    ['sono', 'Hora de desacelerar', `Às ${hm((settings.bedtimeMin - 45 + 1440) % 1440)}`, 'sono'], ['estudo', 'Estudo', `Às ${hm(studyMin)}`, 'estudos'], ['agua', 'Água', 'Às 10h, 14h e 17h', 'dieta']];
  const reminders = list.filter(([, , , m]) => settings.modules[m]);
  const live = state === 'ligado' || state === 'nativo';
  const times = (n: number) => `${n} por dia`;
  return <Screen>
    <TopBar title="Notificações" onBack={() => goBack('/configuracoes')} />
    {state ? <>
      <Txt size={18} weight="semibold">{TEXT[state][0]}</Txt><Muted size={14} style={{ marginTop: 4 }}>{TEXT[state][1]}</Muted>
      {state === 'desligado' ? <Button title="Ligar neste aparelho" loading={busy} onPress={turnOn} style={{ marginTop: 14 }} />
        : state === 'ligado' ? <Row style={{ gap: 10, marginTop: 14 }}><Button title="Enviar um teste" variant="outline" small flex loading={busy} onPress={test} /><Button title="Desligar" variant="outline" small flex disabled={busy} onPress={() => run(disablePush, 'Notificações desligadas neste aparelho.')} /></Row> : null}
    </> : null}
    {live && reminders.length ? <><Section title="Lembretes" />
      {reminders.map(([k, label, note]) => <SwitchRow key={k} label={label} note={note} value={!!settings.reminders?.[k]} onChange={(v) => remind(k, v)} />)}
      {/* O limite é aplicado pelo servidor, que só envia os lembretes da web. No celular eles são do próprio aparelho. */}
      {state === 'ligado' ? <ValueRow title="Limite de lembretes" value={`Até ${times(settings.pushCap)}`} onPress={() => setLimit(settings.pushCap)} /> : null}</> : null}
    {state === 'ligado' && inside ? <><Section title="Mensagens e comunidade" />
      {off ? KINDS.map(([k, label, note]) => <SwitchRow key={k} label={label} note={note} value={!off.includes(k)} onChange={(v) => kind(k, v)} />)
        : failed ? <><Txt accessibilityRole="alert" size={14} color={colors.danger}>{failed}</Txt><Button title="Tentar de novo" variant="outline" small style={{ marginTop: 10 }} onPress={load} /></> : <Muted>Carregando…</Muted>}</> : null}
    <EditSheet title="Limite de lembretes" note="Vale para treino, sono, estudo e água. Mensagens e avisos da comunidade não entram na conta." visible={limit !== null} onClose={() => setLimit(null)}
      onSave={async () => { if (limit === null) return; await savePrefs({ settings: { pushCap: limit } }); void syncNow(); toast(`Até ${times(limit)}.`); }}>
      <Choices items={[...new Set([...LIMITS, settings.pushCap])].sort((a, b) => a - b).map((n) => [n, times(n)] as const)} value={limit ?? settings.pushCap} onChange={setLimit} />
    </EditSheet>
  </Screen>;
}
