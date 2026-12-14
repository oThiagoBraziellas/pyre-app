import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { goBack } from '@/ui/nav';
import { nowBlock, pushCap } from '@/engines';
import { apiConfigured, fn } from '@/integration/api';
import { useStore } from '@/state/store';
import { hm } from '@/state/time';
import { Button, Gap, Icon, LogoP, Muted, Row, Screen, TopBar, Txt } from '@/ui/components';
import { useDayPlan, useNow, useSleepState } from '@/ui/hooks';
import { colors, radius } from '@/ui/theme';

const WEEK = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

// Prévia das superfícies externas: widget (widget-now) e notificações (send-push).
export default function Widget() {
  const now = useNow(10000);
  const plan = useDayPlan(now.date);
  const sleep = useSleepState();
  const settings = useStore((s) => s.data.settings.main);
  const auth = useStore((s) => s.auth);
  const toast = useStore((s) => s.showToast);
  const [sent, setSent] = useState(0);
  const nb = nowBlock(plan?.blocks ?? [], now.min, 120);
  const b = nb.block;
  const d = new Date(now.ms);
  const load = sleep?.readiness.level === 'normal' ? 'Prontidão normal · Carga mantida' : sleep ? `Carga −${sleep.readiness.volumeCutPct}% por dívida de sono` : '';
  const cap = pushCap(sent, settings?.pushCap ?? 4);

  const sendTest = async () => {
    if (!b) return;
    if (!cap.allowed) { toast('Teto diário de notificações atingido.'); return; }
    if (typeof Notification !== 'undefined' && Notification.permission !== 'granted') await Notification.requestPermission();
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') new Notification('PYRE', { body: `${b.title} às ${hm(b.start)}. ${load}.` });
    if (apiConfigured() && auth) { try { await fn.sendPush('PYRE', `${b.title} às ${hm(b.start)}. ${load}.`); } catch { /* sem assinatura push: só local */ } }
    setSent(sent + 1);
  };

  const Note = ({ title, time, body }: { title: string; time: string; body: string }) => (
    <View style={{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 22, padding: 14, flexDirection: 'row', gap: 12 }}>
      <View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: colors.surface3, alignItems: 'center', justifyContent: 'center' }}><LogoP size={18} color={colors.accent} /></View>
      <View style={{ flex: 1 }}>
        <Row><Txt weight="semibold" style={{ flex: 1 }}>PYRE</Txt><Muted size={13}>{time}</Muted></Row>
        <Muted size={13}>{title}</Muted>
        <Txt size={15} style={{ marginTop: 4 }}>{body}</Txt>
      </View>
    </View>
  );

  return (
    <Screen>
      <TopBar title="Widget e notificações" onBack={() => goBack()} />
      <Txt center size={18}>{WEEK[d.getDay()]}, {d.getDate()} de {MONTHS[d.getMonth()]}</Txt>
      <Txt center size={84} weight="regular" num style={{ lineHeight: 96 }}>{hm(now.min)}</Txt>
      <Gap />
      <View style={{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: 16, paddingLeft: 20, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, backgroundColor: colors.accent }} />
        <Row style={{ gap: 8 }}><LogoP size={14} color={colors.accent} /><Txt size={13} weight="bold" color={colors.accent} num>{b ? `${nb.state === 'agora' ? 'AGORA' : 'PRÓXIMO'} · ${hm(b.start)}` : 'LIVRE'}</Txt></Row>
        <Row style={{ marginTop: 6 }}><Txt size={18} weight="bold" style={{ flex: 1 }}>{b ? b.title.replace(' — ', ' · ') : 'Sem bloco nas próximas 2 h'}</Txt><Icon name="arrow-forward" color={colors.textMuted} /></Row>
        <Muted size={14}>{load}</Muted>
      </View>
      <Gap h={28} />
      {b ? <Note title={`Bloco Agora · ${hm(b.start)}`} time="agora" body={`${b.title.split(' —')[0]} pronto. ${load}.`} /> : null}
      <Gap h={10} />
      {sleep && sleep.debt.debtMin ? <Note title={`Sono · ${hm(Math.max(0, (settings?.bedtimeMin ?? 1365) - 40))}`} time="hoje" body={`Dormir às ${hm(settings?.bedtimeMin ?? 1365).replace(':', 'h')} hoje recupera ${sleep.debt.recoveryMinIfBedAt} min da dívida.`} /> : null}
      <Gap h={20} />
      <Button title={`Enviar notificação de teste (${cap.remaining} restantes)`} variant="outline" small onPress={sendTest} disabled={!b} />
      <Muted size={12} center style={{ marginTop: 10 }}>O widget mostra o bloco atual ou o próximo do dia.</Muted>
    </Screen>
  );
}
