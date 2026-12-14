import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { apiConfigured, auth } from '@/integration/api';
import { syncNow } from '@/integration/sync';
import { useStore } from '@/state/store';
import { MODULES } from '@/state/setup';
import { Button, Field, Gap, Icon, IconButton, IconName, LogoP, Muted, ProgressTop, Row, Screen, Txt } from '@/ui/components';
import { colors, radius } from '@/ui/theme';

function Provider({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={{ height: 52, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 22, marginBottom: 12 }}>
      <Icon name={icon} size={22} />
      <Txt size={17} weight="semibold" center style={{ flex: 1 }}>{label}</Txt>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.crimson }} />
    </Pressable>
  );
}

export default function Login() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const profile = useStore((s) => s.data.profile.me);
  const settings = useStore((s) => s.data.settings.main);
  const setAuth = useStore((s) => s.setAuth);
  const setOnboarded = useStore((s) => s.setOnboarded);
  const toast = useStore((s) => s.showToast);
  const [emailOpen, setEmailOpen] = useState(mode === 'login');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const finish = async () => {
    const result = await syncNow();
    if (!result.ok) {
      toast(result.message);
      if (!useStore.getState().auth || !useStore.getState().data.profile.me) {
        setErr(result.message);
        return;
      }
    }
    const p = useStore.getState().data.profile.me;
    if (!p) { router.replace('/onboarding'); return; }
    setOnboarded(true);
    router.replace('/hoje');
  };

  const submit = async (kind: 'login' | 'signup') => {
    if (busy || !apiConfigured()) return;
    if (!/^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(email.trim())) return setErr('Confira o endereço de e-mail.');
    if (pass.length < 8 || pass.length > 200) return setErr('A senha precisa ter de 8 a 200 caracteres.');
    setErr(null); setBusy(true);
    try {
      const r = kind === 'login' ? await auth.login(email.trim(), pass) : await auth.signup(email.trim(), pass, profile?.name);
      setAuth({ token: r.token, userId: r.userId, email: email.trim() });
      await finish();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Falha ao entrar.');
    } finally { setBusy(false); }
  };

  return (
    <Screen footer={<Row><IconButton name="chevron-back" label="Voltar" onPress={() => { if (busy) return; if (router.canGoBack()) router.back(); else router.replace('/welcome'); }} /></Row>}>
      <Gap h={8} />
      <ProgressTop value={1} />
      <View style={{ alignItems: 'center', marginVertical: 22 }}><LogoP size={32} /></View>
      <Gap h={20} />
      <Txt size={26} weight="bold">{profile ? `${profile.name.split(' ')[0]}, sua rotina está pronta.` : 'Entrar na sua conta'}</Txt>
      <Gap h={10} />
      {settings && <Muted>{MODULES.filter(([key]) => settings.modules[key]).map(([, title]) => title).join(' · ')}</Muted>}
      <Gap h={24} />
      {!apiConfigured() ? (
        <Muted>O acesso por e-mail não está configurado neste aparelho.</Muted>
      ) : !emailOpen ? (
        <Provider icon="mail-outline" label="Usar e-mail" onPress={() => setEmailOpen(true)} />
      ) : (<>
        {profile && <Muted size={13} style={{ marginBottom: 14 }}>Ao entrar, seus registros locais serão sincronizados com a conta escolhida.</Muted>}
        <Field value={email} onChangeText={setEmail} placeholder="E-mail" keyboardType="email-address" autoFocus />
        <Gap h={10} />
        <Field value={pass} onChangeText={setPass} placeholder="Senha (mín. 8 caracteres)" secure />
        {err ? <Txt accessibilityRole="alert" color="#FFA6A1" style={{ marginTop: 10 }}>{err}</Txt> : null}
        <Gap h={16} />
        <Row style={{ gap: 10 }}>
          {profile ? <Button title="Criar conta" onPress={() => submit('signup')} loading={busy} disabled={!email.trim() || !pass} flex /> : null}
          <Button title="Entrar" variant={profile ? 'outline' : 'primary'} onPress={() => submit('login')} loading={busy} disabled={!email.trim() || !pass} flex />
        </Row>
      </>)}
      {profile ? (<>
        <Gap h={18} />
        <Button title="Continuar sem conta (offline)" variant="ghost" disabled={busy} onPress={() => { setOnboarded(true); router.replace('/hoje'); }} style={{ borderColor: 'transparent' }} />
        <Muted size={13} center style={{ marginTop: 12 }}>Sem conta, seus dados ficam neste aparelho.</Muted>
      </>) : !apiConfigured() ? (
        <Button title="Configurar sem conta" onPress={() => router.replace('/onboarding')} />
      ) : null}
    </Screen>
  );
}
