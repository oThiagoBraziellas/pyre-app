import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { apiConfigured, auth } from '@/integration/api';
import { syncNow } from '@/integration/sync';
import { useStore } from '@/state/store';
import { Button, Field, Gap, Icon, IconButton, LogoP, Muted, ProgressTop, Row, Screen, Txt } from '@/ui/components';
import { colors } from '@/ui/theme';

type Mode = 'entrar' | 'criar' | 'esqueci';
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

function Check({ value, onChange, children }: { value: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: value }} onPress={() => onChange(!value)}
      style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', paddingVertical: 8 }}>
      <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: value ? colors.accent : colors.borderStrong,
        backgroundColor: value ? colors.accent : 'transparent', alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
        {value ? <Icon name="checkmark" size={15} /> : null}
      </View>
      <View style={{ flex: 1 }}>{children}</View>
    </Pressable>
  );
}

const Link = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Txt accessibilityRole="link" onPress={onPress} color={colors.text} style={{ textDecorationLine: 'underline' }}>{label}</Txt>
);

export default function Login() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const profile = useStore((s) => s.data.profile.me);
  const setAuth = useStore((s) => s.setAuth);
  const setOnboarded = useStore((s) => s.setOnboarded);
  const toast = useStore((s) => s.showToast);
  const [mode, setMode] = useState<Mode>(params.mode === 'login' || !profile ? 'entrar' : 'criar');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [consent, setConsent] = useState(false);
  const [adult, setAdult] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const go = (m: Mode) => { setMode(m); setErr(null); setSent(false); };

  const finish = async (verified: boolean) => {
    if (!verified) { router.replace('/verificar'); return; }
    const result = await syncNow();
    if (!result.ok) toast(result.message);
    const p = useStore.getState().data.profile.me;
    if (!p) { router.replace('/onboarding'); return; }
    setOnboarded(true);
    router.replace('/hoje');
  };

  const submit = async () => {
    if (busy || !apiConfigured()) return;
    const e = email.trim().toLowerCase();
    if (!EMAIL_RE.test(e)) return setErr('Confira o endereço de e-mail.');
    if (mode === 'esqueci') {
      setErr(null); setBusy(true);
      try { await auth.forgot(e); setSent(true); }
      catch (x) { setErr(x instanceof Error ? x.message : 'Falha ao enviar.'); }
      finally { setBusy(false); }
      return;
    }
    if (pass.length < 8 || pass.length > 200) return setErr('A senha precisa ter de 8 a 200 caracteres.');
    if (mode === 'criar' && !consent) return setErr('Para criar a conta, aceite os termos e a política de privacidade.');
    if (mode === 'criar' && !adult) return setErr('O PYRE é para maiores de 18 anos.');
    setErr(null); setBusy(true);
    try {
      const r = mode === 'entrar' ? await auth.login(e, pass) : await auth.signup(e, pass, profile?.name, consent, adult);
      setAuth({ token: r.token, userId: r.userId, email: e, emailVerified: r.emailVerified, refreshedAt: Date.now() });
      await finish(r.emailVerified);
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Falha ao entrar.');
    } finally { setBusy(false); }
  };

  const title = mode === 'esqueci' ? 'Redefinir senha'
    : mode === 'criar' ? (profile ? `${profile.name.split(' ')[0]}, crie sua conta` : 'Criar conta')
    : 'Entrar';
  const sub = mode === 'esqueci' ? 'Enviamos um link para criar uma senha nova.'
    : mode === 'criar' ? 'Com a conta, sua rotina fica salva e aparece em qualquer aparelho.'
    : 'Use o e-mail e a senha da sua conta.';

  return (
    <Screen footer={<Row><IconButton name="chevron-back" label="Voltar" onPress={() => {
      if (busy) return;
      if (mode === 'esqueci') return go('entrar');
      if (router.canGoBack()) router.back(); else router.replace('/welcome');
    }} /></Row>}>
      <Gap h={8} />
      <ProgressTop value={1} />
      <View style={{ alignItems: 'center', marginVertical: 22 }}><LogoP size={32} /></View>
      <Txt size={26} weight="bold">{title}</Txt>
      <Gap h={8} />
      <Muted>{sub}</Muted>
      <Gap h={22} />
      {!apiConfigured() ? (
        <Muted>Este aparelho está sem servidor configurado. Você pode usar o PYRE sem conta.</Muted>
      ) : sent ? (<>
        <Txt>Se existir uma conta com {email.trim()}, o link chega em alguns minutos. Confira também a caixa de spam.</Txt>
        <Gap h={18} />
        <Button title="Voltar para entrar" variant="outline" onPress={() => go('entrar')} />
      </>) : (<>
        <Field label="E-mail" value={email} onChangeText={setEmail} placeholder="E-mail" keyboardType="email-address" autoFocus />
        {mode !== 'esqueci' && (<>
          <Gap h={10} />
          <Field label="Senha" value={pass} onChangeText={setPass} placeholder={mode === 'criar' ? 'Senha (mínimo 8 caracteres)' : 'Senha'} secure />
        </>)}
        {mode === 'criar' && (<>
          <Gap h={12} />
          <Check value={consent} onChange={setConsent}>
            <Txt size={14}>Li e aceito os <Link label="termos de uso" onPress={() => router.push('/termos')} /> e a{' '}
              <Link label="política de privacidade" onPress={() => router.push('/privacidade')} />, inclusive o uso dos meus dados de treino, sono e alimentação para montar a rotina.</Txt>
          </Check>
          <Check value={adult} onChange={setAdult}><Txt size={14}>Tenho 18 anos ou mais.</Txt></Check>
        </>)}
        {err ? <Txt accessibilityRole="alert" color="#FFA6A1" style={{ marginTop: 10 }}>{err}</Txt> : null}
        <Gap h={16} />
        <Button title={mode === 'entrar' ? 'Entrar' : mode === 'criar' ? 'Criar conta' : 'Enviar link'} onPress={submit} loading={busy}
          disabled={!email.trim() || (mode !== 'esqueci' && !pass)} />
        <Gap h={14} />
        {mode === 'entrar' && <Button title="Esqueci a senha" variant="ghost" small onPress={() => go('esqueci')} style={{ borderColor: 'transparent' }} />}
        {mode === 'entrar' && profile && <Button title="Criar conta nova" variant="ghost" small onPress={() => go('criar')} style={{ borderColor: 'transparent' }} />}
        {mode === 'entrar' && !profile && <Muted size={13} center>Ainda não tem conta? Toque em Voltar e depois em Começar.</Muted>}
        {mode === 'criar' && <Button title="Já tenho conta" variant="ghost" small onPress={() => go('entrar')} style={{ borderColor: 'transparent' }} />}
      </>)}
      {profile && mode !== 'esqueci' ? (<>
        <Gap h={8} />
        <Button title="Usar sem conta por enquanto" variant="ghost" small disabled={busy} onPress={() => { setOnboarded(true); router.replace('/hoje'); }} style={{ borderColor: 'transparent' }} />
        <Muted size={12} center style={{ marginTop: 6 }}>Sem conta, os dados ficam só neste aparelho. Você cria a conta depois pelo Perfil e nada se perde.</Muted>
      </>) : null}
    </Screen>
  );
}
