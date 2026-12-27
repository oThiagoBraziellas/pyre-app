import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ApiError, apiConfigured, auth } from '@/integration/api';
import { syncNow } from '@/integration/sync';
import { useStore } from '@/state/store';
import { Button, Field, Gap, Icon, Muted, Screen, IconButton, Wordmark, Row, Txt } from '@/ui/components';
import { colors } from '@/ui/theme';

type Mode = 'entrar' | 'criar' | 'esqueci';
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

function Check({ value, onChange, children }: { value: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <Pressable accessibilityRole="checkbox" aria-checked={value} onPress={() => onChange(!value)}
      style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', paddingVertical: 8 }}>
      <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: value ? colors.accent : colors.textDim,
        backgroundColor: value ? colors.accent : 'transparent', alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
        {value ? <Icon name="checkmark" size={15} color={colors.onPrimary} /> : null}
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

  const { signIn, setAuth, setOnboarded, showToast: toast } = useStore.getState();
  const [mode, setMode] = useState<Mode>(params.mode === 'esqueci' ? 'esqueci' : params.mode === 'criar' ? 'criar' : 'entrar');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [consent, setConsent] = useState(false);
  const [adult, setAdult] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const go = (m: Mode) => { if(busy) return; setPass(''); setMode(m); setErr(null); setSent(false); };

  const submit = async () => {
    if (busy || !apiConfigured()) return;
    const e = email.trim().toLowerCase();
    if (mode === 'criar' && !name.trim()) return setErr('Informe seu nome.');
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
      const r = mode === 'entrar' ? await auth.login(e, pass) : await auth.signup(e, pass, name.trim(), consent, adult);
      await signIn({ token: r.token, userId: r.userId, email: e, name: r.name ?? (mode === 'criar' ? name.trim() : undefined), refreshedAt: Date.now() });
      const sync = await syncNow();
      if (!useStore.getState().auth) return setErr('Sua sessão expirou. Entre novamente.');
      const data = useStore.getState().data;
      const ready = !!(data.profile.me && data.settings.main);
      // Sem baixar os dados da conta, começar do zero apagaria o que já existe nela.
      if (!sync.ok && !ready && mode === 'entrar') { setAuth(null); return setErr('Não deu para baixar os dados da sua conta. Confira a internet e tente de novo.'); }
      if (!sync.ok) toast(sync.message);
      setOnboarded(ready);
      router.replace(ready ? '/hoje' : '/onboarding');
    } catch (x) {
      const m = x instanceof ApiError && x.code === 'rede' ? 'Sem conexão. Para entrar é preciso internet.' : x instanceof Error ? x.message : 'Falha ao entrar.';
      setErr(m);
    } finally { setBusy(false); }
  };

  const title = sent ? 'Confira seu e-mail' : mode === 'esqueci' ? 'Recuperar senha' : mode === 'criar' ? 'Criar conta' : 'Entrar';
  return (
    <Screen style={{flexGrow:1, width:'100%', maxWidth:460, alignSelf:'center', paddingTop:16}}>
      <Row style={{justifyContent:'space-between',marginLeft:-10}}>
      <IconButton name="chevron-back" label="Voltar" onPress={() => {
        if (busy) return;
        if (mode === 'esqueci') return go('entrar');
        if (router.canGoBack()) router.back(); else router.replace('/welcome');
      }} /><Wordmark /></Row>
      <Gap h={mode==='criar'?22:48}/>
      <Txt size={42} weight="bold" accessibilityRole="header" style={{letterSpacing:-1.6}}>{title}</Txt>
      {mode==='esqueci' && !sent ? <Muted style={{marginTop:10}}>Enviaremos um link para você escolher uma nova senha.</Muted> : null}
      <Gap h={26}/>
      {!apiConfigured() ? (
        <Muted>O acesso à conta está indisponível nesta versão.</Muted>
      ) : sent ? (<>
        <Txt>Se existir uma conta com {email.trim()}, o link chega em alguns minutos. Confira também a caixa de spam.</Txt>
        <Gap h={18} />
        <Button title="Voltar para entrar" variant="outline" onPress={() => go('entrar')} />
      </>) : (<>
        {mode === 'criar' ? <><Txt weight="semibold" style={{marginBottom:8}}>Nome</Txt><Field label="Seu nome" value={name} onChangeText={setName} placeholder="Como te chamamos?" autoFocus words /><Gap h={10} /></> : null}
        <Txt weight="semibold" style={{marginBottom:8}}>E-mail</Txt><Field label="E-mail" value={email} onChangeText={setEmail} placeholder="voce@exemplo.com" keyboardType="email-address" autoComplete="email" onSubmit={mode === 'esqueci' ? submit : undefined} />
        {mode !== 'esqueci' && (<>
          <Gap h={16} />
          <Row style={{justifyContent:'space-between', marginBottom:8}}><Txt weight="semibold">Senha</Txt>
          {mode==='entrar' && <Pressable accessibilityRole="button" hitSlop={10} onPress={()=>go('esqueci')}><Txt weight="semibold" size={14} color={colors.accentSoft}>Esqueci a senha</Txt></Pressable>}</Row>
          <Field key={mode} autoComplete={mode==='criar'?'new-password':'current-password'} label="Senha" value={pass} onChangeText={setPass} placeholder={mode === 'criar' ? 'Pelo menos 8 caracteres' : 'Sua senha'} secure onSubmit={submit} />
        </>)}
        {mode === 'criar' && (<>
          <Gap h={12} />
          <Check value={consent} onChange={setConsent}>
            <Txt size={14}>Li e aceito os <Link label="termos de uso" onPress={() => router.push('/termos')} /> e a{' '}
              <Link label="política de privacidade" onPress={() => router.push('/privacidade')} />, inclusive o uso dos meus dados de treino, sono e alimentação para montar a rotina.</Txt>
          </Check>
          <Check value={adult} onChange={setAdult}><Txt size={14}>Tenho 18 anos ou mais.</Txt></Check>
        </>)}
        {err ? <Txt accessibilityRole="alert" color={colors.danger} style={{ marginTop: 10 }}>{err}</Txt> : null}
        <Gap h={26} />
        <Button title={mode === 'entrar' ? 'Entrar na conta' : mode === 'criar' ? 'Criar conta' : 'Enviar link'} onPress={submit} loading={busy}
          disabled={busy} />
        <Gap h={14} />

        {mode === 'entrar' && <Button title="Ainda não tenho conta" variant="outline" small onPress={() => go('criar')} plain />}
        {mode === 'criar' && <Button title="Já tenho conta" variant="outline" small onPress={() => go('entrar')} plain />}
      </>)}
    </Screen>
  );
}
