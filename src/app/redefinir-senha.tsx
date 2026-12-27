import React, { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { auth } from '@/integration/api';
import { useStore } from '@/state/store';
import { Button, Field, Gap, Muted, Screen, Txt, Wordmark } from '@/ui/components';
import { colors } from '@/ui/theme';

export default function RedefinirSenha() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const setAuth = useStore((s) => s.setAuth);
  const [pass, setPass] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);

  const submit = async () => {
    if (pass.length < 8 || pass.length > 200) return setErr('A senha precisa ter de 8 a 200 caracteres.');
    if (pass !== again) return setErr('As duas senhas não são iguais.');
    setErr(''); setBusy(true);
    try {
      await auth.reset(token ?? '', pass);
      // Sessões antigas deixam de valer; quem estava logado entra de novo com a senha nova.
      setAuth(null);
      setDone(true);
    } catch (e) { setErr(e instanceof Error ? e.message : 'Falha ao trocar a senha.'); }
    finally { setBusy(false); }
  };

  return (
    <Screen style={{width:"100%",maxWidth:460,alignSelf:"center"}}>
      <View style={{ marginTop: 24, marginBottom: 40 }}><Wordmark /></View>
      {!token ? (<>
        <Txt size={24} weight="semibold">Link incompleto</Txt>
        <Gap h={10} />
        <Muted>Abra o link exatamente como chegou no e-mail ou peça outro.</Muted>
        <Gap h={20} />
        <Button title="Pedir outro link" onPress={() => router.replace({ pathname: '/login', params: { mode: 'esqueci' } })} />
      </>) : done ? (<>
        <Txt size={24} weight="semibold">Senha trocada</Txt>
        <Gap h={10} />
        <Muted>Por segurança, saímos da conta nos outros aparelhos. Entre com a senha nova.</Muted>
        <Gap h={20} />
        <Button title="Entrar" onPress={() => router.replace({ pathname: '/login', params: { mode: 'login' } })} />
      </>) : (<>
        <Txt size={24} weight="semibold">Crie uma senha nova</Txt>
        <Gap h={18} />
        <Txt style={{marginBottom:8}}>Nova senha</Txt><Field autoComplete="new-password" label="Nova senha" value={pass} onChangeText={setPass} placeholder="Nova senha (mínimo 8 caracteres)" secure autoFocus />
        <Gap h={10} />
        <Txt style={{marginBottom:8}}>Confirmar senha</Txt><Field autoComplete="new-password" label="Repita a senha" value={again} onChangeText={setAgain} placeholder="Repita a senha" secure />
        {err ? <Txt accessibilityRole="alert" color={colors.danger} style={{ marginTop: 10 }}>{err}</Txt> : null}
        <Gap h={16} />
        <Button title="Salvar senha" loading={busy} disabled={!pass || !again} onPress={submit} />
        {err ? <Button title="Pedir outro link" variant="ghost" style={{ marginTop: 8 }} onPress={() => router.replace({ pathname: '/login', params: { mode: 'esqueci' } })} /> : null}
      </>)}
    </Screen>
  );
}
