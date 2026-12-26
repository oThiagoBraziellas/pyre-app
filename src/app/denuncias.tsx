import React, { useState } from 'react';
import { View } from 'react-native';
import { social, type MyReport, type ReportTarget } from '@/integration/social';
import { useStore } from '@/state/store';
import { Button, Card, Field, Gap, Muted, Row, Screen, Section, TopBar, Txt } from '@/ui/components';
import { PyreEmpty } from '@/ui/mascot';
import { goBack } from '@/ui/nav';
import { ago, Inside, Loading, Retry } from '@/ui/social';
import { useRemote, useSocial, why } from '@/ui/social/state';
import { colors } from '@/ui/theme';

export const WHAT: Record<ReportTarget | 'contestacao', string> = { post: 'Publicação', comentario: 'Comentário', pessoa: 'Perfil', clube: 'Clube', mensagem: 'Mensagem', contestacao: 'Contestação' };
const ANSWER: Record<MyReport['status'], string> = { aberta: 'Em análise', mantida: 'Analisada, sem mudança', removida: 'Medida tomada' };

export default function Denuncias() {
  return <Screen><TopBar title="Minhas denúncias" onBack={() => goBack()} /><Inside><Suspended /><List /></Inside></Screen>;
}

function List() {
  const { data, error, reload } = useRemote(() => social.myReports(), 'minhas-denuncias');
  if (!data) return error ? <Retry error={error} onRetry={reload} /> : <Loading />;
  if (!data.reports.length) return <PyreEmpty>Você não fez nenhuma denúncia. Para denunciar, toque nos três pontos de uma publicação, comentário, conversa ou perfil.</PyreEmpty>;
  return <>{data.reports.map((r, i) => <View key={i} style={{ paddingVertical: 14, borderBottomWidth: 1, borderColor: colors.border }}>
    <Row style={{ gap: 12 }}><Txt weight="semibold" style={{ flex: 1 }}>{WHAT[r.target]}</Txt><Txt size={13} weight="semibold" color={r.status === 'aberta' ? colors.accentSoft : colors.textMuted}>{ANSWER[r.status]}</Txt></Row>
    <Muted size={13} style={{ marginTop: 3 }}>{r.reason} · {ago(r.at)}</Muted>
    {r.note ? <Txt size={14} style={{ marginTop: 8 }}>{r.note}</Txt> : null}
  </View>)}</>;
}

/** Quem está suspenso lê o prazo e pode pedir nova análise. */
export function Suspended() {
  const until = useSocial((s) => s.suspendedUntil);
  const toast = useStore((s) => s.showToast);
  const [text, setText] = useState(''); const [busy, setBusy] = useState(false); const [sent, setSent] = useState(false);
  if (!until) return null;
  const send = async () => { setBusy(true); try { await social.appeal(text.trim()); setSent(true); } catch (e) { toast(why(e)); } finally { setBusy(false); } };
  return <><Section title="Sua conta" /><Card>
    <Txt weight="semibold">Suspensa até {new Date(until).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}</Txt>
    <Muted size={14} style={{ marginTop: 4 }}>Você pode ler a comunidade, mas não publicar, comentar nem conversar. Treino, dieta e o resto do app seguem normais.</Muted>
    <Gap h={12} />
    {sent ? <Txt>Pedido enviado. A resposta chega nas notificações.</Txt> : <>
      <Field label="Pedir nova análise" value={text} onChangeText={setText} placeholder="Conte o que aconteceu" multiline maxLength={500} />
      <Gap h={10} /><Button title="Enviar" small loading={busy} disabled={text.trim().length < 10} onPress={send} /></>}
  </Card></>;
}
