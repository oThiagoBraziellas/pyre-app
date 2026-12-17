import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { goBack } from '@/ui/nav';
import { pushCap } from '@/engines';
import { apiConfigured, fn } from '@/integration/api';
import { useStore } from '@/state/store';
import { hm } from '@/state/time';
import { Button, Gap, Icon, LogoP, Muted, Row, Screen, Sheet, TopBar, Txt } from '@/ui/components';
import { useDayPlan, useNow, useSleepState } from '@/ui/hooks';
import { colors } from '@/ui/theme';
import { ActivityContextCard } from '@/ui/ActivityContextCard';
import { activityGroups, widgetPreview, type Activity } from '@/engines/activityContext';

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
  const [sending, setSending] = useState(false);
  const [selection, setSelection] = useState<Activity>();
  const [choosing, setChoosing] = useState(false);
  const strengthTraining = useStore(s => s.data.profile.me?.trainingType === 'musculacao');
  const { block: b, activity } = widgetPreview(plan?.blocks ?? [], now.min, selection, strengthTraining);
  const choose = (next?: Activity) => {
    setSelection(next);
    setChoosing(false);
  };
  const d = new Date(now.ms);
  const readiness = b?.kind === 'treino' && settings?.modules.sono ? sleep?.readiness : null;
  const load = readiness?.message ?? '';
  const body = b ? [b.title, hm(b.start), b.durationMin + ' min', load].filter(Boolean).join(' · ') : '';
  const cap = pushCap(sent, settings?.pushCap ?? 4);

  const sendTest = async () => {
    if (!b) return;
    if (!cap.allowed) { toast('Teto diário de notificações atingido.'); return; }
    if (sending) return;
    setSending(true);
    let pushed = false;
    let local = false;
    try {
      if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
        await Notification.requestPermission();
      }
    } catch { /* A permissão local não impede o teste das inscrições da conta. */ }
    if (apiConfigured() && auth && useStore.getState().auth === auth) {
      try { pushed = (await fn.sendPush('PYRE', body)).sent; } catch { /* Tentar apenas neste aparelho. */ }
    }
    if (!pushed && useStore.getState().auth === auth) {
      try {
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          new Notification('PYRE', { body });
          local = true;
        }
      } catch { /* O navegador pode exigir envio pela assinatura push. */ }
    }
    setSending(false);
    if (pushed || local) {
      setSent(count => count + 1);
      toast(pushed ? 'Notificação de teste enviada.' : 'Teste exibido apenas neste aparelho.');
    } else {
      toast('Não foi possível enviar. Confira as permissões de notificação.');
    }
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
      <Pressable accessibilityRole="button" accessibilityLabel="Escolher atividade da prévia" onPress={() => setChoosing(true)}>
        <Row style={{ minHeight: 48, gap: 8 }}>
          <Muted style={{ flex: 1 }}>Prévia</Muted>
          <Txt weight="medium">{selection ?? 'Automática'}</Txt>
          <Icon name="chevron-down" size={18} />
        </Row>
      </Pressable>
      {b || activity ? <ActivityContextCard block={b} activity={activity} now={now} /> : <>
        <Txt size={20} weight="bold">Sem bloco nas próximas 2 h</Txt>
        <Gap />
        <Button title="Abrir agenda" variant="outline" small onPress={() => router.push('/agenda')} />
      </>}
      <Sheet visible={choosing} onClose={() => setChoosing(false)}>
        <Txt size={20} weight="bold">Prévia por atividade</Txt>
        <Muted size={13}>Só muda esta prévia. A agenda e os alertas continuam iguais.</Muted>
        <Gap />
        <Button title="Automática" small onPress={() => choose()} />
        <ScrollView>
          {Object.entries(activityGroups).map(([group, names]) => <View key={group}>
            <Gap h={20} /><Muted size={13}>{group}</Muted>
            {names.map(name => <Pressable key={name} accessibilityRole="button" aria-selected={selection === name} onPress={() => choose(name)}>
              <Row style={{ minHeight: 48, borderBottomWidth: 1, borderColor: colors.border }}>
                <Txt style={{ flex: 1 }}>{name}</Txt>
                {selection === name && <Icon name="checkmark" />}
              </Row>
            </Pressable>)}
          </View>)}
        </ScrollView>
      </Sheet>
      <Gap h={24} />
      {b && <Note title={activity ?? 'Agenda'} time={hm(b.start)} body={body} />}
      <Gap h={10} />
      {settings?.modules.sono && sleep && sleep.debt.debtMin ? <Note title={`Sono · ${hm(Math.max(0, (settings?.bedtimeMin ?? 1365) - 40))}`} time="hoje" body={`Dormir às ${hm(settings?.bedtimeMin ?? 1365).replace(':', 'h')} hoje recupera ${sleep.debt.recoveryMinIfBedAt} min da dívida.`} /> : null}
      <Gap h={20} />
      <Button title={`Enviar notificação de teste (${cap.remaining} restantes)`} variant="outline" small onPress={sendTest} loading={sending} disabled={!b || !cap.allowed} />
      <Muted size={12} center style={{ marginTop: 10 }}>{selection ? 'A prévia usa os registros de hoje. O teste exige um bloco atual ou futuro.' : 'O widget mostra o bloco atual ou o próximo em até 2 horas.'}</Muted>
    </Screen>
  );
}
