import React, { useEffect, useState } from 'react';
import { Platform, Pressable, Share, View } from 'react-native';
import { router } from 'expo-router';
import { apiConfigured, fn } from '@/integration/api';
import { prepareLogout, refreshPending, syncNow } from '@/integration/sync';
import { exportAll, wipe } from '@/state/db';
import type { ModuleKey, Settings } from '@/state/models';
import { buildMealPlan } from '@/state/plan';
import { useList, useStore } from '@/state/store';
import { fmtInt, hm, parseHM, todayISO } from '@/state/time';
import { Button, Card, Field, Gap, Icon, IconName, Label, LogoP, Muted, Row, Screen, Sheet, Toggle, Txt } from '@/ui/components';
import { colors } from '@/ui/theme';

const MODULES: [ModuleKey, string][] = [['treino', 'Treino'], ['dieta', 'Alimentação'], ['estudos', 'Estudos'], ['sono', 'Sono'], ['agenda', 'Agenda']];

const Line = ({ icon, label, value, onPress, accent, sub }: { icon: IconName; label: string; value?: string; onPress?: () => void; accent?: boolean; sub?: string }) => (
  <Pressable disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? 'button' : undefined} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderTopWidth: 1, borderColor: colors.border }}>
    <Icon name={icon} size={18} color={colors.textMuted} />
    <View style={{ flex: 1 }}><Txt>{label}</Txt>{sub ? <Muted size={12}>{sub}</Muted> : null}</View>
    {value ? <View style={accent ? { backgroundColor: colors.accentSoft, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 } : undefined}><Txt num size={14} color={accent ? colors.text : colors.textMuted}>{value}</Txt></View> : null}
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
  const setAuth = useStore((s) => s.setAuth);
  const setOnboarded = useStore((s) => s.setOnboarded);
  const plans = useList('mealplan');
  const [editing, setEditing] = useState<Editing>(null);
  const [a, setA] = useState(''); const [b, setB] = useState(''); const [c, setC] = useState('');
  const [eraseSession, setEraseSession] = useState<typeof auth | undefined>(undefined);
  const [saving, setSaving] = useState('');
  const latest = React.useRef(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => { void refreshPending(); }, []);
  if (!settings || !profile) return null;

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
    if (editing === 'work' && ha !== null && hb !== null) save({ ...settings, work: { start: ha, end: hb } });
    if (editing === 'training' && ha !== null && hb !== null) { save({ ...settings, training: { start: ha, end: hb } }); put('profile', { ...profile, trainingTimeMin: ha }); }
    if (editing === 'bed' && ha !== null && hb !== null) save({ ...settings, bedtimeMin: ha, wakeMin: hb, sleepGoalMin: Math.round(Number(c.replace(',', '.')) * 60) || 480 });
    if (editing === 'goals') {
      const kcal = Number(a); const p = Number(b); const w = Number(c.replace(',', '.'));
      if (kcal > 800 && p > 20) {
        const restKcal = kcal - p * 4 - settings.goals.fatG * 9;
        save({ ...settings, goals: { ...settings.goals, kcal, proteinG: p, carbsG: Math.max(0, Math.round(restKcal / 4)), waterMl: Math.round(w * 1000) || settings.goals.waterMl } });
        for (const m of buildMealPlan(kcal)) { const cur = plans.find((x) => x.id === m.id); put('mealplan', cur ? { ...m, option: m.option } : m); }
      }
    }
    setEditing(null);
    toast('Configuração salva. A linha do tempo de hoje foi refeita.');
  };

  const doSync = async () => { setBusy(true); const r = await syncNow(); setBusy(false); toast(r.message); };
  const doExport = async () => {
    const rows = await exportAll();
    const json = JSON.stringify({ exportedAt: new Date().toISOString(), docs: rows }, null, 2);
    if (Platform.OS === 'web') {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob); const el = document.createElement('a');
      el.href = url; el.download = `pyre-${todayISO()}.json`; el.click(); URL.revokeObjectURL(url);
    } else await Share.share({ message: json, title: 'PYRE export' });
  };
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
      setAuth(null);
      setOnboarded(false);
      await wipe();
      useStore.setState((s) => ({ data: Object.fromEntries(Object.keys(s.data).map((k) => [k, {}])) as typeof s.data }));
      router.replace('/welcome');
    } catch {
      toast('Não foi possível concluir a limpeza do aparelho.');
    } finally {
      setBusy(false);
    }
  };
  const pending = sync.pending;

  return (
    <Screen>
      <View style={{ alignItems: 'center', paddingTop: 24, gap: 6 }}>
        <View style={{ width: 76, height: 76, borderRadius: 38, borderWidth: 2, borderColor: colors.accent,
          backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', marginBottom: 6 }}>
          <LogoP size={30} />
        </View>
        <Txt center size={25} weight="bold">{profile.name}</Txt>
        <Muted>{auth ? auth.email : 'Perfil offline'}</Muted>
      </View>
      <Row style={{ marginVertical: 22 }}>
        {[
          ...(settings.modules.treino ? [[profile.trainingDays.length + '×', 'Por semana'], [hm(settings.training.start), 'Treino']] : []),
          ...(settings.modules.estudos ? [[hm(profile.studyTimeMin), 'Estudos']] : []),
          ...(settings.modules.sono ? [[hm(settings.bedtimeMin), 'Dormir']] : []),
        ].map(([value, label], i) => (
          <View key={label} style={{ flex: 1, alignItems: 'center', gap: 4, borderLeftWidth: i ? 1 : 0, borderColor: colors.border }}>
            <Txt num size={18} weight="semibold">{value}</Txt>
            <Muted size={13}>{label}</Muted>
          </View>
        ))}
      </Row>
      <Txt size={20} weight="bold">Ajustes</Txt>
      <Gap h={16} />
      <Card>
        <Row style={{ gap: 8 }}><Icon name="cloud-outline" color={colors.textMuted} /><Txt weight="semibold">Conta e sincronização</Txt></Row>
        <Row style={{ gap: 6, marginTop: 6 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: sync.error ? colors.accent : pending ? colors.pending : colors.ok }} />
          <Muted size={13} num style={{ flex: 1 }}>
            {!apiConfigured() ? 'Servidor não configurado' : !auth ? 'Sem conta: dados só neste aparelho' : auth.emailVerified === false ? 'Confirme o e-mail para sincronizar' : sync.error ? sync.error : sync.at || pending === 0 ? 'Tudo salvo na nuvem' : 'Enviando'}{pending ? ` · ${pending} a enviar` : ''}
          </Muted>
        </Row>
        <Row style={{ gap: 10, marginTop: 12 }}>
          {auth ? <Button title="Sincronizar agora" small flex loading={busy} onPress={doSync} /> : <Button title="Criar conta ou entrar" small flex onPress={() => router.push('/login')} disabled={!apiConfigured()} />}
          {auth ? <Button title="Conta" variant="outline" small flex onPress={() => router.push('/conta')} /> : <Button title="Baixar dados" variant="outline" small flex onPress={doExport} />}
        </Row>
      </Card>
      <Gap h={18} /><Label>Módulos ativos</Label><Gap h={8} />
      <Card style={{ paddingVertical: 4 }}>
        {MODULES.map(([k, l], i) => (
          <Row key={k} style={{ paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderColor: colors.border }}>
            <Txt style={{ flex: 1 }}>{l}</Txt>
            <Toggle label={l} value={settings.modules[k]} onChange={(v) => {
              if (v && (k === 'treino' || k === 'dieta') && !profile.goal) {
                router.push({ pathname: '/onboarding', params: { module: k } });
                return;
              }
              save({ ...settings, modules: { ...settings.modules, [k]: v } });
            }} />
          </Row>
        ))}
      </Card>
      <Gap h={18} /><Label>Exibição e acessibilidade</Label><Gap h={8} />
      <Card style={{ gap: 18 }}>
        <Row style={{ gap: 14 }}>
          <View style={{ flex: 1 }}><Txt>Alto contraste</Txt><Muted size={13}>Textos secundários em branco</Muted></View>
          <Toggle label="Alto contraste" value={!!settings.highContrast} onChange={highContrast => display({ highContrast })} />
        </Row>
        <Row style={{ gap: 14 }}>
          <View style={{ flex: 1 }}><Txt>Reduzir movimento</Txt><Muted size={13}>A preferência do aparelho também é respeitada.</Muted></View>
          <Toggle label="Reduzir movimento" value={!!settings.reduceMotion} onChange={reduceMotion => display({ reduceMotion })} />
        </Row>
        <Row style={{ gap: 14 }}>
          <View style={{ flex: 1 }}><Txt>Constância</Txt><Muted size={13}>Sequências, pontos e níveis em Evolução</Muted></View>
          <Toggle label="Mostrar sequências e pontos" value={!!settings.constancia?.enabled}
            onChange={enabled => display({ constancia: { ...settings.constancia, enabled } })} />
        </Row>
        <Row style={{ gap: 14 }}>
          <View style={{ flex: 1 }}><Txt>Vibração ao tocar</Txt><Muted size={13}>Em aparelhos compatíveis, com movimento reduzido desligado.</Muted></View>
          <Toggle label="Vibração ao tocar" value={settings.haptics !== false} onChange={haptics => display({ haptics })} />
        </Row>
        {!!saving && <View accessibilityLiveRegion="polite"><Muted size={13}>{saving}</Muted></View>}
      </Card>
      <Gap h={18} /><Label>Horários</Label><Gap h={8} />
      <Card style={{ paddingVertical: 0 }}>
        <View style={{ marginTop: -1 }}>
          <Line icon="briefcase-outline" label="Trabalho / Aula" value={settings.work ? `${hm(settings.work.start)} – ${hm(settings.work.end)}` : 'Nenhuma'} onPress={() => open('work')} />
          {settings.modules.treino && <Line icon="barbell-outline" label="Treino" value={`${hm(settings.training.start)} – ${hm(settings.training.end)}`} accent onPress={() => open('training')} />}
          <Line icon="moon-outline" label="Dormir" value={hm(settings.bedtimeMin)} onPress={() => open('bed')} />
        </View>
      </Card>
      <Gap h={18} /><Label>Metas e integrações</Label><Gap h={8} />
      <Card style={{ paddingVertical: 0 }}>
        <View style={{ marginTop: -1 }}>
          {settings.modules.dieta && <Line icon="locate-outline" label="Metas diárias" sub={profile.bodyKnown === false ? 'Aproximadas. Informe peso e altura para ajustar.' : undefined} value={`${fmtInt(settings.goals.kcal)} kcal · ${settings.goals.proteinG}g P · ${(settings.goals.waterMl / 1000).toFixed(1).replace('.', ',')}L`} onPress={() => open('goals')} />}
          <Line icon="link-outline" label="Link do widget" sub="Mostra o próximo bloco do dia fora do app" value="Gerar" accent onPress={auth ? tokens : () => toast('Entre na conta para gerar o link.')} />
          <Line icon="notifications-outline" label="Notificações" value={`Até ${settings.pushCap} por dia`} onPress={() => save({ ...settings, pushCap: settings.pushCap >= 6 ? 1 : settings.pushCap + 1 })} />
          <Line icon="phone-portrait-outline" label="Prévia do widget" onPress={() => router.push('/widget')} />
        </View>
      </Card>
      <Gap h={18} />
      <Button title="Refazer a configuração inicial" variant="outline" small onPress={() => router.push('/onboarding')} />
      <Gap h={10} />
      <Button title={auth ? 'Sair da conta' : 'Apagar dados do aparelho'} variant="danger" disabled={busy} onPress={() => logout()} />
      <Muted size={12} center style={{ marginTop: 8 }}>{auth ? 'Sair limpa este aparelho. Seus dados continuam na conta.' : 'Sem conta, apagar remove tudo para sempre.'} {pending && auth ? `${pending} registros ainda não enviados serão perdidos.` : ''}</Muted>

      <Sheet visible={eraseSession === auth} onClose={() => setEraseSession(undefined)}>
        <Txt size={20} weight="bold">Apagar dados deste aparelho?</Txt>
        <Muted>{auth ? 'Os registros ainda não enviados serão perdidos.' : 'Sem conta, todos os registros serão perdidos. Essa ação é permanente.'}</Muted>
        <Gap />
        <Button title="Cancelar" disabled={busy} onPress={() => setEraseSession(undefined)} />
        <Button title="Apagar definitivamente" variant="danger" disabled={busy} onPress={() => logout(true)} />
      </Sheet>
      <Sheet visible={editing !== null} onClose={() => setEditing(null)}>
        <Txt size={20} weight="bold">{{ work: 'Trabalho / Aula', training: 'Janela de Treino', bed: 'Sono', goals: 'Metas diárias' }[editing ?? 'work']}</Txt>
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
