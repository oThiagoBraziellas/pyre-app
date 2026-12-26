import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { auth } from '@/integration/api';
import { syncNow } from '@/integration/sync';
import { useStore } from '@/state/store';
import { Button, Gap, Muted, Screen, Txt, Wordmark } from '@/ui/components';

export default function Verificar() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const session = useStore((s) => s.auth);
  const setAuth = useStore((s) => s.setAuth);
  const setOnboarded = useStore((s) => s.setOnboarded);
  const toast = useStore((s) => s.showToast);
  const hasProfile = useStore((s) => !!s.data.profile.me);
  const [state, setState] = useState<'idle' | 'checking' | 'ok' | 'error'>(token ? 'checking' : 'idle');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) return;
    auth.verifyEmail(token)
      .then(() => {
        setState('ok');
        const cur = useStore.getState().auth;
        if (cur) setAuth({ ...cur, emailVerified: true });
      })
      .catch((e) => { setState('error'); setMsg(e instanceof Error ? e.message : 'Link inválido.'); });
  }, [token, setAuth]);

  const enter = async () => {
    const cur = useStore.getState().auth;
    if (!cur) { router.replace({ pathname: '/login', params: { mode: 'login' } }); return; }
    setBusy(true);
    try {
      const me = await auth.me();
      if (!me.emailVerified) { toast('Ainda não recebemos a confirmação. Abra o link do e-mail.'); return; }
      setAuth({ ...cur, emailVerified: true });
      await syncNow();
      if (!useStore.getState().data.profile.me) { router.replace('/onboarding'); return; }
      setOnboarded(true);
      router.replace('/hoje');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Falha ao conferir.');
    } finally { setBusy(false); }
  };

  const resend = async () => {
    setBusy(true);
    try {
      const r = await auth.resendVerification();
      toast(r.alreadyVerified ? 'Seu e-mail já está confirmado.' : 'Enviamos um novo link.');
      if (r.alreadyVerified) await enter();
    } catch (e) { toast(e instanceof Error ? e.message : 'Falha ao reenviar.'); }
    finally { setBusy(false); }
  };

  const leave = () => { setAuth(null); router.replace('/welcome'); };

  return (
    <Screen>
      <View style={{ marginTop: 24, marginBottom: 40 }}><Wordmark /></View>
      {state === 'checking' && <Txt size={22} weight="semibold">Confirmando seu e-mail…</Txt>}
      {state === 'ok' && (<>
        <Txt size={26} weight="semibold">E-mail confirmado</Txt>
        <Gap h={10} />
        <Muted>Sua conta está ativa.</Muted>
        <Gap h={24} />
        <Button title={session ? 'Continuar' : 'Entrar'} loading={busy} onPress={enter} />
      </>)}
      {state === 'error' && (<>
        <Txt size={26} weight="semibold">Não deu para confirmar</Txt>
        <Gap h={10} />
        <Muted>{msg}</Muted>
        <Gap h={24} />
        {session ? <Button title="Enviar um link novo" loading={busy} onPress={resend} /> : <Button title="Entrar" onPress={() => router.replace({ pathname: '/login', params: { mode: 'login' } })} />}
      </>)}
      {state === 'idle' && (<>
        <Txt size={26} weight="semibold">Confirme seu e-mail</Txt>
        <Gap h={10} />
        <Txt>Enviamos um link para {session?.email ?? 'o seu e-mail'}. Abra o link neste ou em outro aparelho e depois volte aqui.</Txt>
        <Gap h={8} />
        <Muted size={13}>Não chegou em alguns minutos? Confira a caixa de spam ou peça outro link.</Muted>
        <Gap h={24} />
        <Button title="Já confirmei" loading={busy} onPress={enter} />
        <Gap h={10} />
        <Button title="Enviar outro link" variant="outline" disabled={busy || !session} onPress={resend} />
        <Gap h={10} />
        {hasProfile ? <><Button title="Entrar e confirmar depois" variant="ghost" onPress={() => { setOnboarded(true); router.replace('/hoje'); }} />
          <Muted size={13} center style={{ marginTop: 8 }}>Até confirmar, os dados ficam só neste aparelho.</Muted><Gap h={10} /></> : null}
        <Button title="Usar outra conta" variant="ghost" small onPress={leave} style={{ borderColor: 'transparent' }} />
      </>)}
    </Screen>
  );
}
