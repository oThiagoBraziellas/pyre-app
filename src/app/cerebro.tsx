import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { outcomeOf, readState, type Outcome } from '@/engines/brain';
import { useBrain } from '@/state/brain';
import { savePrefs } from '@/state/prefs';
import { useStore } from '@/state/store';
import { fullDate } from '@/state/time';
import { Facts } from '@/ui/Cerebro';
import { Button, Gap, Muted, Row, Screen, Section, Sheet, TopBar, Txt } from '@/ui/components';
import { useNow } from '@/ui/hooks';
import { PyreEmpty } from '@/ui/mascot';
import { goBack } from '@/ui/nav';
import { SwitchRow } from '@/ui/settings';
import { colors } from '@/ui/theme';

const RESULT: Record<Outcome, string> = { feito: 'Treino feito', nao: 'Não aconteceu', aguardando: 'Ainda vai acontecer', desconhecido: 'Sem registro' };

/** Onde corrigir cada registro usado. */
const FIX: Record<string, [string, string]> = { sono: ['Corrigir noites', '/sono'], demanda: ['Ver treinos', '/evolucao'], funcao: ['Ver treinos', '/evolucao'], recursos: ['Responder como estou', '/hoje'], comida: ['Corrigir refeições', '/dieta'], rotina: ['Mudar dias de treino', '/configuracoes/rotina'] };

/** Os registros que pesam nas sugestões, sem nota geral, com a origem e o limite de cada um. */
export default function Cerebro() {
  const now = useNow();
  const { input } = useBrain(now.date, now.min);
  const settings = useStore((s) => s.data.settings.main);
  const [clearing, setClearing] = useState(false);
  if (!input || !settings) return null;
  const axes = readState(input);
  const past = [...input.decisions].sort((a, b) => b.at - a.at);
  const clear = () => { past.forEach((d) => useStore.getState().remove('decisions', d.id)); setClearing(false); useStore.getState().showToast('Escolhas apagadas.'); };
  return <Screen>
    <TopBar title="Como o plano foi ajustado" onBack={() => goBack('/configuracoes/areas')} />
    <Muted>As sugestões usam só estes registros. Nada muda sem você aceitar.</Muted><Gap h={8} />
    <View>{axes.map((a) => <View key={a.key} style={{ gap: 10, paddingVertical: 16, borderBottomWidth: 1, borderColor: colors.border }}>
      <View><Muted size={14}>{a.label}</Muted><Txt size={20} weight="semibold">{a.reading}</Txt></View>
      <Facts items={a.facts} />
      <Muted size={13} num>{a.have ? `${Math.min(a.have, a.of)} de ${a.of} registros para comparar bem. ` : ''}{a.limit}</Muted>
      {FIX[a.key] ? <Button title={FIX[a.key][0]} variant="outline" small onPress={() => router.push(FIX[a.key][1] as never)} style={{ alignSelf: 'flex-start' }} /> : null}
    </View>)}</View>

    <Section title="O que você escolheu" right={past.length ? <Button title="Apagar" variant="ghost" small onPress={() => setClearing(true)} /> : null} />
    {past.length ? past.slice(0, 12).map((d) => { const r = outcomeOf(d, input); return <Row key={d.id} style={{ minHeight: 60, gap: 12, borderBottomWidth: 1, borderColor: colors.border }}>
      <View style={{ flex: 1 }}><Txt weight="semibold" size={16}>{d.label ?? 'Dispensou a sugestão'}</Txt><Muted size={13} num>{fullDate(d.date)}</Muted></View>
      {r ? <Muted size={13}>{RESULT[r]}</Muted> : null}
    </Row>; }) : <PyreEmpty move="procurar">Suas escolhas aparecem aqui, com o que aconteceu depois.</PyreEmpty>}
    <Gap h={12} /><Muted size={13}>As opções que você mais aceita aparecem primeiro. Guardado por 90 dias.</Muted>

    <Section title="Controle" />
    <SwitchRow label="Sugestões do dia" note="Desligadas, o plano fica como está. Avisos de segurança continuam." value={settings.brain !== false} onChange={(brain) => savePrefs({ settings: { brain } })} />
    {(settings.focusUntil ?? '') >= now.date ? <Row style={{ gap: 14, paddingVertical: 12 }}>
      <View style={{ flex: 1 }}><Txt>Treinos curtos</Txt><Muted size={13} num>Até {fullDate(settings.focusUntil!)}</Muted></View>
      <Button title="Encerrar" variant="outline" small onPress={() => void useStore.getState().put('settings', { ...settings, focusUntil: undefined })} />
    </Row> : null}
    <Muted size={13}>O PYRE organiza sua rotina. Não faz diagnóstico nem substitui médico, nutricionista ou professor.</Muted>
    <Sheet visible={clearing} onClose={() => setClearing(false)}>
      <Txt size={22} weight="semibold">Apagar suas escolhas?</Txt><Gap h={8} /><Muted>Elas saem do aparelho e da conta. Treinos, refeições e sono continuam.</Muted>
      <Gap h={16} /><Button title="Apagar" variant="danger" onPress={clear} /><Gap h={10} /><Button title="Cancelar" variant="light" onPress={() => setClearing(false)} />
    </Sheet>
  </Screen>;
}
