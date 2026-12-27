import React, { useEffect, useState } from 'react';
import { Platform, Share } from 'react-native';
import { router } from 'expo-router';
import { apiConfigured, auth } from '@/integration/api';
import { disablePush } from '@/integration/push';
import { prepareLogout, refreshPending, syncNow } from '@/integration/sync';
import { useRun } from '@/run/tracker';
import { useStore } from '@/state/store';
import { hm, nowMin, todayISO } from '@/state/time';
import { Button, Field, Gap, ListItem, Muted, Row, Screen, Section, Sheet, TopBar, Txt } from '@/ui/components';
import { LinkRow } from '@/ui/layout/Hub';
import { goBack } from '@/ui/nav';
import { EditSheet } from '@/ui/settings';
import { colors } from '@/ui/theme';

function download(name: string, text: string, type: string) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const el = document.createElement('a');
  el.href = url; el.download = name; el.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const records = (n: number) => n === 1 ? '1 registro' : `${n} registros`;
const said = (e: unknown, other: string) => e instanceof Error ? e.message : other;
type Open = null | 'senha' | 'sair' | 'limpar' | 'excluir';

export default function Conta() {
  const session = useStore((s) => s.auth);
  const onboarded = useStore((s) => s.onboarded);
  const { pending, at, error, offline } = useStore((s) => s.syncState);
  const toast = useStore((s) => s.showToast);
  const running = useRun((s) => !!s.active);
  const [open, setOpen] = useState<Open>(null);
  const [cur, setCur] = useState(''); const [next, setNext] = useState(''); const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [left, setLeft] = useState<number | null>(null); // registros que se perderiam ao sair
  const [leaving, setLeaving] = useState<typeof session>(null);
  useEffect(() => { void refreshPending(); }, []);
  if (!session) return null;

  const show = (o: Open) => { setCur(''); setNext(''); setPassword(''); setErr(''); setLeft(null); setLeaving(session); setOpen(o); };
  const close = () => { if (!busy) show(null); };
  const guard = async (f: () => Promise<void>, other: string) => { setBusy(true); setErr(''); try { await f(); } catch (e) { setErr(said(e, other)); } finally { setBusy(false); } };

  const sync = async () => { setBusy(true); const r = await syncNow(); setBusy(false); toast(r.message); };
  const changePassword = async () => {
    if (next.length < 8) return 'A senha nova precisa ter pelo menos 8 caracteres.';
    let r;
    try { r = await auth.changePassword(cur, next); } catch (e) { return said(e, 'Não deu para trocar a senha.'); }
    useStore.getState().setAuth({ ...session, token: r.token, refreshedAt: Date.now() });
    toast('Senha trocada. Os outros aparelhos vão pedir login de novo.');
  };
  const exportData = async (format: 'json' | 'csv') => {
    setBusy(true);
    try {
      // O arquivo sai do servidor: o que ainda está só no aparelho precisa subir antes.
      const r = await syncNow();
      if (!r.ok) return toast(`${r.message} O arquivo só sai completo depois de sincronizar.`);
      const { csv, ...rest } = await auth.exportData();
      const name = `pyre-dados-${todayISO()}.${format}`; const text = format === 'csv' ? csv : JSON.stringify(rest, null, 2);
      if (Platform.OS === 'web') download(name, text, format === 'csv' ? 'text/csv;charset=utf-8' : 'application/json');
      else await Share.share({ title: name, message: text });
      toast(`${records(rest.records.length)} no arquivo.`);
    } catch (e) { toast(said(e, 'Não deu para exportar.')); }
    finally { setBusy(false); }
  };

  /** Sai de vez. Só apaga a cópia do aparelho depois de enviar tudo ou de a pessoa aceitar a perda. */
  const logout = (accept: boolean) => guard(async () => {
    if (!accept) {
      const action = await prepareLogout(leaving);
      if (action === 'cancel') { setOpen(null); return; }
      if (action === 'confirm') { await refreshPending(); setLeft(useStore.getState().syncState.pending); return; }
    }
    const now = useStore.getState().auth;
    if (now && now !== leaving) { setOpen(null); return; }
    await disablePush();
    await useStore.getState().reset();
    router.replace('/welcome');
  }, 'Não deu para limpar este aparelho. Seus registros continuam aqui.');
  const clear = () => guard(async () => {
    const r = await syncNow();
    await refreshPending();
    const n = useStore.getState().syncState.pending;
    if (!r.ok || n) return setErr(`${n ? `${records(n)} ainda sem enviar. ` : ''}${r.ok ? '' : r.message} Nada foi apagado.`.trim());
    await useStore.getState().clearLocal();
    const back = await syncNow();
    setOpen(null);
    toast(back.ok ? 'Cópia refeita com o que está na sua conta.' : 'Cópia apagada. Seus registros estão na conta e voltam na próxima sincronização.');
  }, 'Não deu para limpar este aparelho.');
  const remove = () => guard(async () => {
    await auth.deleteAccount(password);
    // Daqui em diante a conta já não existe: uma falha local não pode dizer que a exclusão falhou.
    await disablePush();
    try { await useStore.getState().reset(); toast('Conta e registros excluídos.'); }
    catch { useStore.getState().setAuth(null); toast('Conta excluída. A cópia deste aparelho não pôde ser apagada: remova o app ou limpe os dados do navegador.'); }
    router.replace('/welcome');
  }, 'Não deu para excluir a conta.');

  const state = !apiConfigured() ? 'Sem servidor: tudo fica só neste aparelho' : error ? `${offline ? 'Sem internet' : error}${pending ? ` · ${records(pending)} sem enviar` : ''}` : pending ? `${records(pending)} sem enviar` : at ? `Em dia · atualizado às ${hm(nowMin(new Date(at)))}` : 'Ainda não sincronizou nesta sessão';
  const RUN = 'Há uma corrida em andamento. Termine ou descarte antes.';
  return <Screen>
    <TopBar title="Conta e privacidade" note={session.email} onBack={() => goBack(onboarded ? '/configuracoes' : '/onboarding')} />
    {onboarded ? <LinkRow icon="create-outline" title="Dados pessoais" to="/editar-perfil" /> : null}
    <ListItem title="Sincronização" subtitle={state} right={<Button title="Sincronizar" variant="outline" small loading={busy && !open} onPress={() => void sync()} />} />
    <ListItem title="Trocar senha" onPress={() => show('senha')} />
    <Section title="Seus dados" />
    <Muted size={14}>Baixe tudo o que está salvo na sua conta.</Muted><Gap h={10} />
    <Row style={{ gap: 10 }}><Button title="Completo (JSON)" variant="outline" small flex disabled={busy} onPress={() => void exportData('json')} /><Button title="Planilha (CSV)" variant="outline" small flex disabled={busy} onPress={() => void exportData('csv')} /></Row>
    <Gap h={10} />
    <ListItem title="Política de privacidade e contato" onPress={() => router.push('/privacidade')} />
    <ListItem title="Termos de uso" onPress={() => router.push('/termos')} />
    <Section title="Sair e apagar" />
    <ListItem title="Sair da conta" subtitle="Seus registros continuam na conta" onPress={() => show('sair')} />
    {onboarded ? <ListItem title="Limpar dados deste aparelho" subtitle="Apaga a cópia local e baixa de novo da conta" onPress={() => show('limpar')} /> : null}
    <ListItem title="Excluir conta" subtitle="Apaga a conta e todos os registros" onPress={() => show('excluir')} />

    <EditSheet title="Trocar senha" note="Encerra a sessão nos outros aparelhos." visible={open === 'senha'} onClose={close} onSave={changePassword}>
      <Field label="Senha atual" value={cur} onChangeText={setCur} placeholder="Senha atual" secure /><Gap h={10} />
      <Field label="Senha nova" value={next} onChangeText={setNext} placeholder="Senha nova, com 8 caracteres ou mais" secure />
    </EditSheet>
    <Sheet visible={open === 'sair' || open === 'limpar' || open === 'excluir'} onClose={close}>
      <Txt size={22} weight="semibold" accessibilityRole="header">{open === 'sair' ? left ? `${records(left)} sem enviar` : 'Sair da conta?' : open === 'limpar' ? 'Limpar dados deste aparelho?' : 'Excluir conta?'}</Txt><Gap h={8} />
      <Muted>{open === 'sair' ? left ? 'Esses registros só existem neste aparelho. Se você sair agora, eles se perdem.' : 'Enviamos o que falta e limpamos este aparelho. Seus registros continuam na conta.'
        : open === 'limpar' ? 'Enviamos o que falta, apagamos a cópia local e baixamos de novo. Sua conta não muda. A conexão de saúde deste aparelho precisa ser ligada outra vez.'
        : 'Apaga na hora a conta e todos os treinos, refeições, sono, estudos e o perfil na comunidade. Não dá para desfazer.'}</Muted>
      {open === 'excluir' ? <><Gap /><Field label="Senha" value={password} onChangeText={setPassword} placeholder="Digite sua senha" secure /></> : null}
      {err || (running && open !== 'excluir') ? <Txt accessibilityRole="alert" size={14} color={colors.danger} style={{ marginTop: 12 }}>{err || RUN}</Txt> : null}
      <Gap h={18} />
      <Button title="Cancelar" variant="light" disabled={busy} onPress={close} /><Gap h={10} />
      {open === 'sair' ? <><Button title={left ? 'Tentar enviar de novo' : 'Sair'} variant="outline" loading={busy} disabled={running} onPress={() => void logout(false)} />
        {left ? <Button title={`Sair e perder ${records(left)}`} variant="danger" style={{ marginTop: 10 }} disabled={busy || running} onPress={() => void logout(true)} /> : null}</>
        : open === 'limpar' ? <Button title="Limpar e baixar de novo" variant="outline" loading={busy} disabled={running} onPress={() => void clear()} />
        : <Button title="Excluir para sempre" variant="danger" loading={busy} disabled={!password} onPress={() => void remove()} />}
    </Sheet>
  </Screen>;
}
