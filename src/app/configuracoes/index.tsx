import React, { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { hub, useHealth } from '@/health';
import { pushState, type PushState } from '@/integration/push';
import { MODULES } from '@/state/setup';
import { useStore } from '@/state/store';
import { hm } from '@/state/time';
import { Screen, TopBar } from '@/ui/components';
import { LinkRow } from '@/ui/layout/Hub';
import { goBack } from '@/ui/nav';
import { SyncNotice } from '@/ui/settings';

const PUSH: Record<PushState, string> = { nativo: 'Lembretes neste aparelho', ligado: 'Ligadas neste aparelho', desligado: 'Desligadas', negado: 'Bloqueadas no navegador', instalar: 'Precisa instalar o PYRE', 'sem-suporte': 'Sem suporte neste navegador' };

export default function Configuracoes() {
  const settings = useStore((s) => s.data.settings.main);
  const email = useStore((s) => s.auth?.email);
  const reminders = Object.values(settings?.reminders ?? {}).filter(Boolean).length;
  const link = useHealth((s) => s.link);
  const [push, setPush] = useState<PushState | null>(null);
  useFocusEffect(useCallback(() => { let live = true; void pushState().then((s) => { if (live) setPush(s); }).catch(() => {}); return () => { live = false; }; }, []));
  if (!settings) return null;
  const on = settings.modules;
  const routine = [settings.work && `Trabalho às ${hm(settings.work.start)}`, on.treino && `treino às ${hm(settings.training.start)}`, `dormir às ${hm(settings.bedtimeMin)}`].filter((x): x is string => !!x).join(' · ');
  const look = [settings.highContrast && 'Alto contraste', settings.reduceMotion && 'movimento reduzido', settings.haptics === false && 'sem vibração'].filter((x): x is string => !!x).join(' · ');
  const links = [settings.icalEnabled && 'Agenda externa', link && hub, settings.links?.['widget-now'] && 'widget', settings.links?.['sleep-intake'] && 'sono por automação'].filter((x): x is string => !!x).join(' · ');
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  return <Screen>
    <TopBar title="Configurações" onBack={() => goBack('/perfil')} />
    <SyncNotice />
    <LinkRow icon="time-outline" title="Minha rotina" note={cap(routine)} to="/configuracoes/rotina" />
    <LinkRow icon="options-outline" title="Áreas e metas" note={MODULES.filter(([k]) => on[k]).map(([, l]) => l).join(', ') || 'Nenhuma área ativa'} to="/configuracoes/areas" />
    <LinkRow icon="notifications-outline" title="Notificações" note={push === 'nativo' ? reminders ? `${reminders} ${reminders === 1 ? 'lembrete ligado' : 'lembretes ligados'}` : 'Nenhum lembrete ligado' : push ? PUSH[push] : undefined} to="/notificacoes" />
    <LinkRow icon="contrast-outline" title="Aparência e acessibilidade" note={cap(look) || 'Padrão'} to="/configuracoes/aparencia" />
    <LinkRow icon="link-outline" title="Conexões" note={links ? cap(links) : 'Nada conectado'} to="/conexoes" />
    <LinkRow icon="person-circle-outline" title="Conta e privacidade" note={email} to="/conta" />
  </Screen>;
}
