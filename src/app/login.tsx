import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { apiConfigured, auth } from '@/integration/api';
import { syncNow } from '@/integration/sync';
import { useStore } from '@/state/store';
import { fmtInt, hm } from '@/state/time';
import { Button, Field, Gap, Icon, IconButton, IconName, LogoP, Muted, ProgressTop, Row, Screen, Txt } from '@/ui/components';
import { colors, radius } from '@/ui/theme';

function Provider({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={{ height: 60, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 22, marginBottom: 12 }}>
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
    await syncNow();
    const p = useStore.getState().data.profile.me;
    if (!p) { router.replace('/onboarding'); return; }
    setOnboarded(true);
    router.replace('/hoje');
  };

  const submit = async (kind: 'login' | 'signup') => {
    setErr(null); setBusy(true);
    try {
      const r = kind === 'login' ? await auth.login(email.trim(), pass) : await auth.signup(email.trim(), pass, profile?.name);
      setAuth({ token: r.token, userId: r.userId, email: email.trim() });
      await finish();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Falha ao entrar.');
    } finally { setBusy(false); }
  };

  const unavailable = (p: string) => toast(`Login com ${p} ainda não configurado. Use e-mail ou continue sem conta.`);

  return (
    <Screen footer={<Row><IconButton name="chevron-back" label="Voltar" onPress={() => router.back()} /></Row>}>
      <Gap h={8} />
      <ProgressTop value={1} />
      <View style={{ alignItems: 'center', marginVertical: 22 }}><LogoP size={32} /></View>
      {profile ? (
        <View style={{ alignItems: 'flex-end', gap: 8 }}>
          <View style={{ backgroundColor: colors.text, borderRadius: 20, paddingHorizontal: 18, paddingVertical: 12 }}><Txt color={colors.onPrimary}>{profile.restrictions}</Txt></View>
          <View style={{ backgroundColor: colors.text, borderRadius: 20, paddingHorizontal: 18, paddingVertical: 12 }}>
            <Txt color={colors.onPrimary} num>Treino {hm(profile.trainingTimeMin)} · Estudo {hm(profile.studyTimeMin)}</Txt>
          </View>
        </View>
      ) : null}
      <Gap h={28} />
      {settings ? <Row style={{ gap: 8 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent }} /><Txt color={colors.accent} num>Meta: {fmtInt(settings.goals.kcal)} kcal · {settings.goals.proteinG} g P</Txt></Row> : null}
      <Txt size={26} weight="bold" style={{ marginTop: 8 }}>{profile ? 'Tudo calibrado. Como quer entrar?' : 'Entrar na sua conta'}</Txt>
      <Gap h={28} />
      {!emailOpen ? (<>
        <Provider icon="logo-apple" label="Continuar com Apple" onPress={() => unavailable('Apple')} />
        <Provider icon="logo-google" label="Continuar com Google" onPress={() => unavailable('Google')} />
        <Provider icon="mail-outline" label="Usar e-mail" onPress={() => setEmailOpen(true)} />
      </>) : (<>
        <Field value={email} onChangeText={setEmail} placeholder="E-mail" keyboardType="email-address" autoFocus />
        <Gap h={10} />
        <Field value={pass} onChangeText={setPass} placeholder="Senha (mín. 8 caracteres)" secure />
        {err ? <Txt color={colors.accent} style={{ marginTop: 10 }}>{err}</Txt> : null}
        {!apiConfigured() ? <Muted size={13} style={{ marginTop: 10 }}>Servidor não configurado neste build. Continue sem conta.</Muted> : null}
        <Gap h={16} />
        <Row style={{ gap: 10 }}>
          {profile ? <Button title="Criar conta" onPress={() => submit('signup')} loading={busy} disabled={!email.includes('@') || pass.length < 8} flex /> : null}
          <Button title="Entrar" variant={profile ? 'outline' : 'primary'} onPress={() => submit('login')} loading={busy} disabled={!email.includes('@') || pass.length < 8} flex />
        </Row>
      </>)}
      {profile ? (<>
        <Gap h={18} />
        <Button title="Continuar sem conta (offline)" variant="outline" small onPress={() => { setOnboarded(true); router.replace('/hoje'); }} style={{ borderColor: 'transparent' }} />
      </>) : null}
    </Screen>
  );
}
