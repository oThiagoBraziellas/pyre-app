import React, { useState } from 'react';
import { Platform, Share } from 'react-native';
import { apiConfigured, fn } from '@/integration/api';
import type { Settings } from '@/state/models';
import { savePrefs } from '@/state/prefs';
import { getState, useStore } from '@/state/store';
import { fullDate, todayISO } from '@/state/time';
import { Button, Gap, Icon, ListItem, Muted, Sheet, Txt, type IconName } from './components';
import { why } from './social/state';
import { colors } from './theme';

type Scope = keyof NonNullable<Settings['links']>;

/** Link com acesso limitado. Só nasce depois de confirmar, nunca aparece escrito na tela e pode ser desativado aqui. */
export function ExternalLink({ scope, title, icon, gives, children }: { scope: Scope; title: string; icon: IconName; /** o que quem tem o link consegue fazer */ gives: string; children?: React.ReactNode }) {
  const link = useStore((s) => s.data.settings.main?.links?.[scope]);
  const toast = useStore((s) => s.showToast);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState(''); // só na memória, até a folha fechar
  const [error, setError] = useState('');
  const save = (value?: { id: string; at: number }) => savePrefs({ settings: { links: { ...getState().data.settings.main?.links, [scope]: value } } });
  const close = () => { setOpen(false); setUrl(''); setError(''); };
  const run = async (f: () => Promise<void>) => { setBusy(true); setError(''); try { await f(); } catch (e) { setError(why(e)); } finally { setBusy(false); } };
  // Link que o servidor não conhece mais já está desativado.
  const revoke = (id: string) => fn.tokenRevoke(id).catch((e) => { if ((e as { status?: number }).status !== 404) throw e; });
  const create = () => run(async () => {
    if (link) { await revoke(link.id); await save(undefined); }
    const made = await fn.tokenIssue(scope);
    try { await save({ id: made.id, at: Date.now() }); } catch (e) { await revoke(made.id).catch(() => {}); throw e; }
    setUrl(made.url);
  });
  const off = () => run(async () => { if (link) await revoke(link.id); await save(undefined); close(); toast('Link desativado. Quem tinha o endereço perdeu o acesso.'); });
  const copy = () => run(async () => {
    if (Platform.OS === 'web') { await navigator.clipboard.writeText(url); toast('Link copiado.'); } else await Share.share({ message: url });
  });
  return <>
    <ListItem left={<Icon name={icon} color={colors.textMuted} />} title={title} subtitle={link ? `Ativo desde ${fullDate(todayISO(new Date(link.at)))}` : 'Desativado'} onPress={() => setOpen(true)} />
    <Sheet visible={open} onClose={close}>
      <Txt size={22} weight="semibold" accessibilityRole="header">{title}</Txt><Gap h={8} />
      <Muted>{gives}</Muted><Gap h={8} />
      <Muted>Quem tiver o endereço usa sem senha. Guarde como uma senha e desative quando quiser.</Muted>
      {children}
      {error ? <Txt accessibilityRole="alert" size={14} color={colors.danger} style={{ marginTop: 12 }}>{error}</Txt> : null}
      <Gap h={18} />
      {url ? <><Button title={Platform.OS === 'web' ? 'Copiar link' : 'Enviar link'} icon="copy-outline" loading={busy} onPress={() => void copy()} /><Muted size={13} center style={{ marginTop: 10 }}>Copie agora. Por segurança, ele não aparece de novo.</Muted></>
        : <Button title={link ? 'Trocar por um link novo' : 'Criar link'} variant={link ? 'outline' : 'primary'} disabled={!apiConfigured()} loading={busy} onPress={() => void create()} />}
      {link ? <Button title="Desativar link" variant="danger" style={{ marginTop: 10 }} disabled={busy} onPress={() => void off()} /> : null}
      <Button title="Fechar" variant="ghost" style={{ marginTop: 10 }} disabled={busy} onPress={close} />
    </Sheet>
  </>;
}
