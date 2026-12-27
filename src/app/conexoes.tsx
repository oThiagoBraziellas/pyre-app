import React, { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { router } from 'expo-router';
import { connectHealth, disconnectHealth, hub, manageHealth, PREFIX, syncHealth, useHealth } from '@/health';
import relogio from '../../modules/pyre-relogio';
import { useStore } from '@/state/store';
import { addDays, fmtInt, fullDate, hm, nowMin, todayISO } from '@/state/time';
import { BarChart } from '@/ui/charts';
import { Button, Card, Gap, Icon, ListItem, Muted, Row, Screen, Section, Sheet, Tile, TopBar, Txt } from '@/ui/components';
import { ExternalLink } from '@/ui/ExternalLink';
import { goBack } from '@/ui/nav';
import { colors } from '@/ui/theme';

const imported = (docs: Record<string, unknown>) => Object.keys(docs).filter((id) => id.startsWith(PREFIX)).length;
const plural = (n: number, one: string, many: string) => `${fmtInt(n)} ${n === 1 ? one : many}`;
const when = (t: number) => { const d = new Date(t); const day = todayISO(d); return `${day === todayISO() ? 'hoje' : fullDate(day)} às ${hm(nowMin(d))}`; };
const ios = Platform.OS === 'ios';

export default function Conexoes() {
  const { status, link, denied, busy, error } = useHealth();
  const nights = useStore((s) => imported(s.data.sleep));
  const weights = useStore((s) => imported(s.data.weight));
  const toast = useStore((s) => s.showToast);
  const settings = useStore((s) => s.data.settings.main);
  const [watch, setWatch] = useState(false);
  useEffect(() => { void relogio?.available().then(setWatch).catch(() => {}); }, []);
  const [leaving, setLeaving] = useState(false);
  const [working, setWorking] = useState(false);
  useEffect(() => { void syncHealth(); }, []);

  const connect = async () => {
    setWorking(true);
    const ok = await connectHealth();
    setWorking(false);
    if (ok) toast(`${hub} conectado.`);
  };
  const disconnect = async (remove: boolean) => {
    setWorking(true);
    const ok = await disconnectHealth(remove);
    setWorking(false); setLeaving(false);
    if (ok) toast(remove ? 'Desconectado. Os dados importados foram apagados.' : 'Desconectado. Os dados importados ficaram no aparelho.');
  };

  if (!settings) return null;
  const today = todayISO();
  const steps = link?.steps ?? [];
  const count = (d: string) => steps.find((s) => s.date === d)?.count ?? 0;
  const problem = error ?? link?.error;
  const usable = status === 'ok';

  return (
    <Screen>
      <TopBar title="Conexões" onBack={() => goBack('/configuracoes')} />
      <Section title={hub ?? 'Apple Saúde e Health Connect'} />
      <Card>
        <Row style={{ gap: 10 }}>
          <Icon name={link && usable ? 'checkmark-circle' : 'heart-outline'} color={link && usable ? colors.accent : colors.textMuted} />
          <Txt weight="semibold" style={{ flex: 1 }}>
            {!hub ? 'Disponível no app do celular' : status === 'nao' ? 'Não disponível neste aparelho' : status === 'falta' ? `Instale ou atualize o ${hub}` : link ? 'Conectado' : 'Não conectado'}
          </Txt>
        </Row>
        <Gap h={8} />
        <Muted size={14}>Lê: sono, peso, passos e batimento em repouso.</Muted>
        <Muted size={14}>Grava: treinos de força e corridas concluídos depois de conectar.</Muted>
        <Muted size={14}>O que é lido fica neste aparelho. O que você anota à mão sempre vale mais.</Muted>
        {!hub ? <><Gap h={8} /><Muted size={14}>O navegador não tem acesso a esses dados. Abra o PYRE no iPhone ou no Android para conectar.</Muted></> : null}
        {link ? <>
          <Gap h={8} />
          <Muted size={14} num>{link.lastSync ? `Última leitura: ${when(link.lastSync)}.` : 'Ainda sem leitura.'}</Muted>
          <Muted size={14} num>Importados: {plural(nights, 'noite', 'noites')} e {plural(weights, 'peso', 'pesos')}.</Muted>
          {link.missing.length ? <Muted size={14}>Sem permissão: {link.missing.join(', ')}.</Muted> : null}
          {ios ? <Muted size={14}>A Apple não informa ao app se você recusou a leitura. Se algo não aparecer, confira no app Saúde.</Muted> : null}
        </> : null}
        {denied && !link ? <Txt accessibilityRole="alert" size={14} color={colors.danger} style={{ marginTop: 8 }}>Nenhuma permissão foi liberada. Se a janela não abrir de novo, libere em Gerenciar permissões.</Txt> : null}
        {problem ? <Txt accessibilityRole="alert" size={14} color={colors.danger} style={{ marginTop: 8 }}>{problem}</Txt> : null}
        {hub && status === 'falta' ? <><Gap h={14} /><Button title={`Abrir ${hub} na loja`} onPress={manageHealth} /></> : null}
        {usable && !link ? <><Gap h={14} /><Button title={`Conectar ao ${hub}`} loading={working} onPress={connect} /></> : null}
        {usable && link ? <>
          <Gap h={14} />
          <Button title="Sincronizar agora" loading={busy} disabled={working} onPress={() => void syncHealth(true)} />
          {!ios && link.missing.length ? <><Gap h={10} /><Button title="Permitir o que falta" variant="outline" small loading={working} onPress={connect} /></> : null}
        </> : null}
        {usable && (link || denied) ? <><Gap h={10} /><Button title="Gerenciar permissões" variant="outline" small onPress={manageHealth} /></> : null}
        {link ? <><Gap h={10} /><Button title="Desconectar" variant="danger" small disabled={working} onPress={() => setLeaving(true)} /></> : null}
      </Card>

      {steps.length || link?.restingBpm ? <>
        <Gap />
        <Row style={{ gap: 12 }}>
          {steps.length ? <Tile icon="walk-outline" title="Passos hoje" value={fmtInt(count(today))} /> : null}
          {link?.restingBpm ? <Tile icon="heart-outline" title="Em repouso" value={link.restingBpm} note="batimentos por minuto" /> : null}
        </Row>
      </> : null}
      {steps.length > 1 ? <>
        <Section title="Passos por dia" />
        <BarChart height={160} goal={0} bars={Array.from({ length: 14 }, (_, i) => { const d = addDays(today, i - 13); return { label: d.slice(8), value: count(d), top: '' }; })} />
      </> : null}

      <Section title="Garmin, Samsung Health, Fitbit e outros" />
      <Muted>Eles chegam pelo {hub ?? 'Apple Saúde ou pelo Health Connect'}. No app do seu relógio, ative o envio para lá. O PYRE lê o que ele gravar.</Muted>
      <Muted size={13} style={{ marginTop: 6 }}>Cada app decide o que envia, e nem todos enviam nos dois sistemas.</Muted>

      <Section title="Relógio" />
      <ListItem left={<Icon name="watch-outline" color={watch ? colors.accent : colors.textMuted} />} title={watch ? 'Relógio conectado' : relogio ? 'Nenhum relógio com o PYRE' : 'Disponível no app do celular'}
        subtitle={watch ? 'O treino aberto no celular aparece no pulso' : 'Instale o PYRE no Wear OS ou no Apple Watch para ver a série e o descanso no pulso'} />

      <Section title="Agenda externa" />
      <ListItem left={<Icon name="calendar-outline" color={colors.textMuted} />} title="Google, Outlook ou iCloud"
        subtitle={!settings.icalUrl ? 'Não conectada' : !settings.icalEnabled ? 'Pausada' : settings.icalLastSync ? `Ligada · última leitura ${when(settings.icalLastSync)}` : 'Ligada'}
        onPress={() => router.push({ pathname: '/agenda', params: { conectar: '1' } })} />

      <Section title="Links para outros apps" />
      <ExternalLink scope="widget-now" title="Widget da próxima atividade" icon="phone-portrait-outline" gives="Um app de widget lê o nome e o horário da próxima atividade do seu dia. Não vê refeições, sono, treinos passados nem dados do corpo.">
        <Button title="Ver a prévia" variant="ghost" small style={{ marginTop: 12 }} onPress={() => router.push('/widget')} />
      </ExternalLink>
      {settings.modules.sono ? <ExternalLink scope="sleep-intake" title="Sono por automação" icon="moon-outline" gives="Um app de automação grava suas horas de sono. Só escreve: não lê nenhum registro.">
        <Muted size={13} style={{ marginTop: 8 }}>No app, use uma requisição POST com o JSON {'{ "date": "AAAA-MM-DD", "minutes": 450 }'}.</Muted>
      </ExternalLink> : null}

      <Sheet visible={leaving} onClose={() => setLeaving(false)}>
        <Txt size={20} weight="semibold">Desconectar o {hub}?</Txt>
        <Gap h={8} />
        <Muted>O PYRE para de ler e de gravar. O que você anotou à mão continua. Para retirar também a permissão, use Gerenciar permissões.</Muted>
        <Gap h={16} />
        <Button title="Manter o que foi importado" variant="outline" disabled={working} onPress={() => disconnect(false)} />
        <Gap h={10} />
        <Button title="Apagar o que foi importado" variant="danger" disabled={working} onPress={() => disconnect(true)} />
        <Gap h={10} />
        <Button title="Cancelar" variant="light" disabled={working} onPress={() => setLeaving(false)} />
      </Sheet>
    </Screen>
  );
}
