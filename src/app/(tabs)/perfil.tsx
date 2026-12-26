import React, { useEffect, useState } from 'react';
import { MIN_KCAL } from '@/engines';
import { Platform, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { apiConfigured, fn } from '@/integration/api';
import { disablePush } from '@/integration/push';
import { prepareLogout, refreshPending, syncNow } from '@/integration/sync';
import type { ModuleKey, Settings } from '@/state/models';
import { resizeMealPlan } from '@/state/plan';
import { useList, useStore } from '@/state/store';
import { fmtInt, hm, parseHM, todayISO } from '@/state/time';
import { Button, Card, Field, Gap, Icon, IconButton, IconName, Muted, Row, Screen, Section, Sheet, Toggle, Txt } from '@/ui/components';
import { Carteira, figureFor } from '@/ui/Carteira';
import { LinkRow } from '@/ui/layout/Hub';
import { PyreSays } from '@/ui/mascot';
import { ProfileHead } from '@/ui/social/ProfileHead';
import { useSocial } from '@/ui/social/state';
import { streakLabel, useTraining } from '@/ui/training';
import { colors } from '@/ui/theme';

const MODULES: [ModuleKey, string][] = [['treino', 'Treino'], ['dieta', 'Alimentação'], ['estudos', 'Estudos'], ['sono', 'Sono'], ['agenda', 'Agenda']];

const Line = ({ icon, label, value, onPress, sub }: { icon: IconName; label: string; value?: string; onPress?: () => void; sub?: string }) => (
  <Pressable disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? 'button' : undefined} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.border }}>
    <Icon name={icon} size={18} color={colors.textMuted} />
    <View style={{ flex: 1 }}><Txt>{label}</Txt>{sub ? <Muted size={12}>{sub}</Muted> : null}</View>
    {value ? <Txt num size={14} color={colors.textMuted}>{value}</Txt> : null}
    {onPress ? <Icon name="chevron-forward" size={16} color={colors.textDim} /> : null}
  </Pressable>
);

type Editing = null | 'work' | 'training' | 'bed' | 'goals';

export default function Perfil() {
  const settings = useStore((s) => s.data.settings.main);
  const profile = useStore((s) => s.data.profile.me);
  const auth = useStore((s) => s.auth);
  const sync = useStore((s) => s.syncState);
  const put = useStore((s) => s.put);
  const toast = useStore((s) => s.showToast);
  const reset = useStore((s) => s.reset);
  const plans = useList('mealplan');
  const training = useTraining(todayISO());
  const { me: social, status, unread, moderator } = useSocial();
  const [editing, setEditing] = useState<Editing>(null);
  const [a, setA] = useState(''); const [b, setB] = useState(''); const [c, setC] = useState('');
  const [eraseSession, setEraseSession] = useState<typeof auth | undefined>(undefined);
  const [saving, setSaving] = useState('');
  const latest = React.useRef(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => { void refreshPending(); }, []);
  if (!settings || !profile || !auth) return null;

  const display = async (patch: Partial<Settings>) => {
    const revision = ++latest.current;
    setSaving('Salvando…');
    try {
      await put('settings', { ...useStore.getState().data.settings.main, ...patch });
      if (revision === latest.current) setSaving('Preferências salvas neste aparelho.');
    } catch {
      if (revision === latest.current) setSaving('Falha ao salvar. Tente novamente.');
    }
  };
  const save = (s: Settings) => { put('settings', s); useStore.getState().remove('blocks', todayISO()); };
  const open = (e: Editing) => {
    setEditing(e);
    if (e === 'work') { setA(settings.work ? hm(settings.work.start) : '09:00'); setB(settings.work ? hm(settings.work.end) : '18:00'); }
    if (e === 'training') { setA(hm(settings.training.start)); setB(hm(settings.training.end)); }
    if (e === 'bed') { setA(hm(settings.bedtimeMin)); setB(hm(settings.wakeMin)); setC(String(settings.sleepGoalMin / 60)); }
    if (e === 'goals') { setA(String(settings.goals.kcal)); setB(String(settings.goals.proteinG)); setC(String(settings.goals.waterMl / 1000)); }
  };
  const commit = () => {
    const ha = parseHM(a); const hb = parseHM(b);
    if (editing !== 'goals' && (ha === null || hb === null || ha === hb)) return toast('Confira os horários. Use o formato 23:00.');
    if (editing === 'work' && ha !== null && hb !== null) save({ ...settings, work: { start: ha, end: hb } });
    if (editing === 'training' && ha !== null && hb !== null) { save({ ...settings, training: { start: ha, end: hb } }); put('profile', { ...profile, trainingTimeMin: ha }); }
    if (editing === 'bed' && ha !== null && hb !== null) save({ ...settings, bedtimeMin: ha, wakeMin: hb, sleepGoalMin: Math.min(720, Math.max(240, Math.round(Number(c.replace(',', '.')) * 60) || 480)) });
    if (editing === 'goals') {
      const kcal = Number(a); const p = Number(b); const w = Number(c.replace(',', '.'));
      if (!(kcal >= MIN_KCAL && kcal <= 8000)) return toast('Use de 1.200 a 8.000 kcal. Abaixo disso, só com acompanhamento profissional.');
      if (!(p > 20 && p * 4 + settings.goals.fatG * 9 <= kcal)) return toast('Essa proteína não cabe nas calorias do dia.');
      const restKcal = kcal - p * 4 - settings.goals.fatG * 9;
      save({ ...settings, goals: { ...settings.goals, kcal, proteinG: p, carbsG: Math.max(0, Math.round(restKcal / 4)), waterMl: Math.round(w * 1000) || settings.goals.waterMl } });
      for (const m of resizeMealPlan(plans, kcal, profile.avoid)) put('mealplan', m);
    }
    setEditing(null);
    toast('Configuração salva. A linha do tempo de hoje foi refeita.');
  };

  const doSync = async () => { setBusy(true); const r = await syncNow(); setBusy(false); toast(r.message); };
  const tokens = async () => {
    try { const r = await fn.tokenIssue('widget-now'); toast(`URL do widget: ${r.url}`); }
    catch (e) { toast(e instanceof Error ? e.message : 'Falha ao gerar token.'); }
  };
  const logout = async (confirmed = false) => {
    if (busy) return;
    setBusy(true);
    try {
      if (confirmed) {
        if (eraseSession !== useStore.getState().auth) return;
      } else {
        const action = await prepareLogout(auth);
        const current = useStore.getState().auth;
        if (action === 'cancel' || (current && current !== auth)) return;
        if (action === 'confirm') {
          setEraseSession(current);
          return;
        }
      }
      setEraseSession(undefined);
      await disablePush();
      await reset();
      router.replace('/welcome');
    } catch {
      toast('Não foi possível concluir a limpeza do aparelho.');
    } finally {
      setBusy(false);
    }
  };
  const pending = sync.pending;
  const on = settings.modules;
  const stats = ([on.treino && ['treinos feitos', String(training.done.length + training.runs.length)], on.treino && ['semanas seguidas', String(training.streak.weeks)], on.dieta && settings.goals.kcal > 0 && ['kcal por dia', fmtInt(settings.goals.kcal)], on.sono && ['horas de sono', String(Math.round(settings.sleepGoalMin / 6) / 10).replace('.', ',')]] as (false | [string, string])[]).filter((x) => !!x).slice(0, 3);

  return (
    <Screen>
      <Row style={{ minHeight: 56, marginTop: 4 }}><Txt size={34} weight="display" accessibilityRole="header" style={{ flex: 1 }}>Perfil</Txt>
        <IconButton name="chatbubble-outline" label="Conversas" size={22} dot={unread.messages > 0} onPress={() => router.push('/conversas' as never)} /><IconButton name="notifications-outline" label="Notificações" size={23} dot={unread.notices > 0} onPress={() => router.push('/avisos')} /></Row>
      <Carteira name={profile.name.split(' ')[0]} move={on.treino ? figureFor(profile) : 'ler'} days={on.treino ? profile.trainingDays : []} stats={stats} />
      <Gap h={18} />
      {social ? <Card><ProfileHead p={social} /><Row style={{ gap: 10, marginTop: 16 }}><Button title="Ver perfil" variant="ghost" small flex onPress={() => router.push(`/pessoa/${social.handle}` as never)} /><Button title="Editar" variant="outline" small flex onPress={() => router.push('/perfil-social' as never)} /></Row></Card>
        : status === 'fora' ? <PyreSays onPress={() => router.push('/perfil-social' as never)} note="Publique, siga pessoas e entre em clubes">Crie seu perfil na comunidade</PyreSays> : null}
      <Section title="Meu progresso" />
      <LinkRow title="Evolução" note={training.streak.weeks ? streakLabel(training.streak) : 'Treinos, recordes e períodos'} icon="stats-chart-outline" to="/evolucao" />
      <LinkRow title="Peso" icon="trending-up-outline" to="/progresso" />
      <LinkRow title="Medidas" icon="body-outline" to="/medidas" />
      <LinkRow title="Como o Pyre te lê" icon="pulse-outline" to="/cerebro" />
      <Gap h={24} />
      <Card>
        <Row style={{ gap: 8 }}><Txt weight="semibold">Conta e sincronização</Txt></Row><Muted size={13}>{auth.email}</Muted>
        <Row style={{ gap: 6, marginTop: 6 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: sync.error ? colors.danger : pending ? colors.textDim : colors.text }} />
          <Muted size={13} num style={{ flex: 1 }}>
            {!apiConfigured() ? 'Servidor não configurado' : sync.error ? sync.error : sync.at && !pending ? 'Tudo salvo na nuvem' : 'Enviando'}{pending ? ` · ${pending} a enviar` : ''}
          </Muted>
        </Row>
        <Row style={{ gap: 10, marginTop: 12 }}>
          <Button title="Sincronizar agora" small flex loading={busy} onPress={doSync} />
          <Button title="Conta" variant="outline" small flex onPress={() => router.push('/conta')} />
        </Row>
      </Card>
      <Section title="Módulos ativos" />
      <View>
        {MODULES.map(([k, l]) => (
          <Row key={k} style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.border }}>
            <Txt style={{ flex: 1 }}>{l}</Txt>
            <Toggle label={l} value={settings.modules[k]} onChange={(v) => {
              if (v && (k === 'treino' || k === 'dieta') && !profile.goal) return router.push({ pathname: '/onboarding', params: { module: k } });
              save({ ...settings, modules: { ...settings.modules, [k]: v } });
            }} />
          </Row>
        ))}
      </View>
      <Section title="Exibição e acessibilidade" />
      <View>
        <Row style={{ gap: 14, paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.border }}>
          <View style={{ flex: 1 }}><Txt>Alto contraste</Txt><Muted size={12}>Textos secundários em branco</Muted></View>
          <Toggle label="Alto contraste" value={!!settings.highContrast} onChange={highContrast => display({ highContrast })} />
        </Row>
        <Row style={{ gap: 14, paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.border }}>
          <View style={{ flex: 1 }}><Txt>Reduzir movimento</Txt><Muted size={12}>A preferência do aparelho também vale.</Muted></View>
          <Toggle label="Reduzir movimento" value={!!settings.reduceMotion} onChange={reduceMotion => display({ reduceMotion })} />
        </Row>
        <Row style={{ gap: 14, paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.border }}>
          <View style={{ flex: 1 }}><Txt>Sequências e pontos</Txt><Muted size={12}>Aparecem em Evolução</Muted></View>
          <Toggle label="Sequências e pontos" value={!!settings.constancia?.enabled} onChange={enabled => display({ constancia: { ...settings.constancia, enabled } })} />
        </Row>
        <Row style={{ gap: 14, paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.border }}>
          <View style={{ flex: 1 }}><Txt>Vibração ao tocar</Txt><Muted size={12}>Em aparelhos compatíveis</Muted></View>
          <Toggle label="Vibração ao tocar" value={settings.haptics !== false} onChange={haptics => display({ haptics })} />
        </Row>
        {saving ? <View accessibilityLiveRegion="polite"><Muted size={13} style={{ marginTop: 8 }}>{saving}</Muted></View> : null}
      </View>
      <Section title="Avisos" />
      <LinkRow title="Notificações" note="Lembretes, mensagens e comunidade" icon="notifications-outline" to="/notificacoes" />
      {status === 'dentro' ? <LinkRow title="Minhas denúncias" note="O que você denunciou e a resposta" icon="flag-outline" to="/denuncias" /> : null}
      {moderator ? <LinkRow title="Moderação" note="Denúncias esperando decisão" icon="shield-checkmark-outline" to="/moderacao" /> : null}
      <Section title="Horários" />
        <View>
          <Line icon="briefcase-outline" label="Trabalho / Aula" value={settings.work ? `${hm(settings.work.start)} – ${hm(settings.work.end)}` : 'Nenhuma'} onPress={() => open('work')} />
          {settings.modules.treino && <Line icon="barbell-outline" label="Treino" value={`${hm(settings.training.start)} – ${hm(settings.training.end)}`} onPress={() => open('training')} />}
          <Line icon="moon-outline" label="Dormir" value={hm(settings.bedtimeMin)} onPress={() => open('bed')} />
        </View>
      <Section title="Metas e integrações" />
        <View>
          {settings.modules.dieta && <Line icon="locate-outline" label="Metas diárias" sub={profile.bodyKnown === false ? 'Aproximadas. Informe peso e altura para ajustar.' : undefined} value={`${fmtInt(settings.goals.kcal)} kcal · ${settings.goals.proteinG}g P · ${(settings.goals.waterMl / 1000).toFixed(1).replace('.', ',')}L`} onPress={() => open('goals')} />}
          <Line icon="heart-outline" label="Conexões" sub="Apple Saúde, Health Connect, relógio e agenda" onPress={() => router.push('/conexoes')} />
          <Line icon="link-outline" label="Link do widget" sub="Mostra o próximo bloco do dia fora do app" value="Gerar" onPress={tokens} />
          <Line icon="notifications-outline" label="Notificações" value={`Até ${settings.pushCap} por dia`} onPress={() => save({ ...settings, pushCap: settings.pushCap >= 6 ? 1 : settings.pushCap + 1 })} />
          <Line icon="phone-portrait-outline" label="Prévia do widget" onPress={() => router.push('/widget')} />
        </View>
      <Gap h={24} />
      <Button title="Refazer a configuração inicial" variant="outline" small onPress={() => router.push('/onboarding')} />
      <Gap h={10} />
      <Button title="Sair da conta" variant="danger" disabled={busy} onPress={() => logout()} />
      <Muted size={12} center style={{ marginTop: 8 }}>Sair limpa este aparelho. Seus dados continuam na conta. {pending ? `${pending} registros ainda não enviados serão perdidos.` : ''}</Muted>

      <Sheet visible={eraseSession === auth} onClose={() => setEraseSession(undefined)}>
        <Txt size={20} weight="semibold">Apagar dados deste aparelho?</Txt>
        <Muted>Os registros ainda não enviados serão perdidos.</Muted>
        <Gap />
        <Button title="Cancelar" variant="light" disabled={busy} onPress={() => setEraseSession(undefined)} />
        <Gap h={10} />
        <Button title="Apagar definitivamente" variant="danger" disabled={busy} onPress={() => logout(true)} />
      </Sheet>
      <Sheet visible={editing !== null} onClose={() => setEditing(null)}>
        <Txt size={20} weight="semibold">{{ work: 'Trabalho / Aula', training: 'Janela de Treino', bed: 'Sono', goals: 'Metas diárias' }[editing ?? 'work']}</Txt>
        <Gap />
        <Row style={{ gap: 10 }}>
          <View style={{ flex: 1 }}><Muted size={13}>{editing === 'goals' ? 'kcal' : editing === 'bed' ? 'Deitar' : 'Início'}</Muted><Field value={a} onChangeText={setA} keyboardType={editing === 'goals' ? 'numeric' : 'default'} /></View>
          <View style={{ flex: 1 }}><Muted size={13}>{editing === 'goals' ? 'Proteína (g)' : editing === 'bed' ? 'Acordar' : 'Fim'}</Muted><Field value={b} onChangeText={setB} keyboardType={editing === 'goals' ? 'numeric' : 'default'} /></View>
        </Row>
        {editing === 'bed' || editing === 'goals' ? (<><Gap h={8} /><Muted size={13}>{editing === 'bed' ? 'Meta de sono (horas)' : 'Água (litros)'}</Muted><Field value={c} onChangeText={setC} keyboardType="decimal-pad" /></>) : null}
        {editing === 'work' ? <Button title="Sem janela de trabalho" variant="outline" small style={{ marginTop: 10 }} onPress={() => { save({ ...settings, work: null }); setEditing(null); }} /> : null}
        <Gap h={14} />
        <Button title="Salvar" onPress={commit} />
      </Sheet>
    </Screen>
  );
}
