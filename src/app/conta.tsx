import React, { useState } from 'react';
import { Platform, Share } from 'react-native';
import { router } from 'expo-router';
import { auth } from '@/integration/api';
import { wipe } from '@/state/db';
import { useStore } from '@/state/store';
import { todayISO } from '@/state/time';
import { Button, Card, Field, Gap, IconButton, Muted, Row, Screen, Sheet, Txt } from '@/ui/components';
import { colors } from '@/ui/theme';

function download(name: string, text: string, type: string) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const el = document.createElement('a');
  el.href = url; el.download = name; el.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Conta() {
  const session = useStore((s) => s.auth);
  const setAuth = useStore((s) => s.setAuth);
  const setOnboarded = useStore((s) => s.setOnboarded);
  const toast = useStore((s) => s.showToast);
  const [sheet, setSheet] = useState<null | 'senha' | 'excluir'>(null);
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  if (!session) {
    return (
      <Screen>
        <Gap h={24} />
        <Txt size={24} weight="bold">Sem conta</Txt>
        <Gap h={8} />
        <Muted>Seus dados estão só neste aparelho. Crie uma conta para guardar tudo na nuvem.</Muted>
        <Gap h={20} />
        <Button title="Criar conta ou entrar" onPress={() => router.push('/login')} />
      </Screen>
    );
  }

  const close = () => { setSheet(null); setCur(''); setNext(''); setConfirm(''); setErr(''); };

  const changePassword = async () => {
    if (next.length < 8) return setErr('A senha nova precisa ter pelo menos 8 caracteres.');
    setBusy(true); setErr('');
    try {
      const r = await auth.changePassword(cur, next);
      setAuth({ ...session, token: r.token, refreshedAt: Date.now() });
      close();
      toast('Senha trocada. Os outros aparelhos vão pedir login de novo.');
    } catch (e) { setErr(e instanceof Error ? e.message : 'Falha ao trocar a senha.'); }
    finally { setBusy(false); }
  };

  const exportData = async (format: 'json' | 'csv') => {
    setBusy(true);
    try {
      const r = await auth.exportData();
      const { csv, ...rest } = r;
      const text = format === 'csv' ? csv : JSON.stringify(rest, null, 2);
      const name = `pyre-dados-${todayISO()}.${format}`;
      if (Platform.OS === 'web') download(name, text, format === 'csv' ? 'text/csv;charset=utf-8' : 'application/json');
      else await Share.share({ title: name, message: text });
      toast(`${r.records.length} registros exportados.`);
    } catch (e) { toast(e instanceof Error ? e.message : 'Falha ao exportar.'); }
    finally { setBusy(false); }
  };

  const remove = async () => {
    setBusy(true); setErr('');
    try {
      await auth.deleteAccount(confirm);
      setAuth(null); setOnboarded(false); await wipe();
      useStore.setState((s) => ({ data: Object.fromEntries(Object.keys(s.data).map((k) => [k, {}])) as typeof s.data }));
      close();
      router.replace('/welcome');
      toast('Conta e dados excluídos.');
    } catch (e) { setErr(e instanceof Error ? e.message : 'Falha ao excluir.'); }
    finally { setBusy(false); }
  };

  return (
    <Screen footer={<Row><IconButton name="chevron-back" label="Voltar" onPress={() => (router.canGoBack() ? router.back() : router.replace('/perfil'))} /></Row>}>
      <Gap h={16} />
      <Txt size={26} weight="bold">Conta</Txt>
      <Gap h={4} />
      <Muted>{session.email}</Muted>
      <Gap h={18} />
      {session.emailVerified === false && (<>
        <Card>
          <Txt weight="semibold">E-mail ainda não confirmado</Txt>
          <Muted size={13} style={{ marginTop: 4 }}>Enquanto não confirmar, seus dados ficam só neste aparelho.</Muted>
          <Gap h={10} />
          <Button title="Confirmar e-mail" small onPress={() => router.push('/verificar')} />
        </Card>
        <Gap h={14} />
      </>)}
      <Card>
        <Txt weight="semibold">Senha</Txt>
        <Muted size={13} style={{ marginTop: 4 }}>Trocar a senha encerra a sessão nos outros aparelhos.</Muted>
        <Gap h={10} />
        <Button title="Trocar senha" variant="outline" small onPress={() => setSheet('senha')} />
      </Card>
      <Gap h={14} />
      <Card>
        <Txt weight="semibold">Seus dados</Txt>
        <Muted size={13} style={{ marginTop: 4 }}>Baixe tudo o que está salvo na sua conta.</Muted>
        <Gap h={10} />
        <Row style={{ gap: 10 }}>
          <Button title="Baixar JSON" variant="outline" small flex loading={busy} onPress={() => exportData('json')} />
          <Button title="Baixar CSV" variant="outline" small flex disabled={busy} onPress={() => exportData('csv')} />
        </Row>
      </Card>
      <Gap h={14} />
      <Card>
        <Txt weight="semibold">Privacidade</Txt>
        <Gap h={8} />
        <Row style={{ gap: 10 }}>
          <Button title="Política de privacidade" variant="ghost" small flex onPress={() => router.push('/privacidade')} />
          <Button title="Termos de uso" variant="ghost" small flex onPress={() => router.push('/termos')} />
        </Row>
      </Card>
      <Gap h={14} />
      <Card>
        <Txt weight="semibold" color={colors.accent}>Excluir conta</Txt>
        <Muted size={13} style={{ marginTop: 4 }}>Apaga a conta e todos os registros na hora. Não dá para desfazer.</Muted>
        <Gap h={10} />
        <Button title="Excluir conta" variant="danger" small onPress={() => setSheet('excluir')} />
      </Card>

      <Sheet visible={sheet !== null} onClose={close}>
        {sheet === 'senha' ? (<>
          <Txt size={20} weight="bold">Trocar senha</Txt>
          <Gap />
          <Field label="Senha atual" value={cur} onChangeText={setCur} placeholder="Senha atual" secure />
          <Gap h={10} />
          <Field label="Senha nova" value={next} onChangeText={setNext} placeholder="Senha nova (mínimo 8 caracteres)" secure />
          {err ? <Txt accessibilityRole="alert" color="#FFA6A1" style={{ marginTop: 10 }}>{err}</Txt> : null}
          <Gap h={14} />
          <Button title="Salvar" loading={busy} disabled={!cur || !next} onPress={changePassword} />
        </>) : (<>
          <Txt size={20} weight="bold">Excluir conta</Txt>
          <Gap h={8} />
          <Muted>Digite sua senha para confirmar. Todos os treinos, refeições, sono e estudos serão apagados.</Muted>
          <Gap />
          <Field label="Senha" value={confirm} onChangeText={setConfirm} placeholder="Senha" secure />
          {err ? <Txt accessibilityRole="alert" color="#FFA6A1" style={{ marginTop: 10 }}>{err}</Txt> : null}
          <Gap h={14} />
          <Button title="Excluir para sempre" variant="danger" loading={busy} disabled={!confirm} onPress={remove} />
        </>)}
      </Sheet>
    </Screen>
  );
}
