import React, { useState } from 'react';
import { View } from 'react-native';
import { outcomeOf, readState, type Outcome } from '@/engines/brain';
import { useBrain } from '@/state/brain';
import { useStore } from '@/state/store';
import { fullDate } from '@/state/time';
import { Facts } from '@/ui/Cerebro';
import { Bar, Button, Card, Gap, Muted, Row, Screen, Section, Sheet, Toggle, TopBar, Txt } from '@/ui/components';
import { useNow } from '@/ui/hooks';
import { PyreEmpty } from '@/ui/mascot';
import { Reveal } from '@/ui/motion';
import { goBack } from '@/ui/nav';
import { colors } from '@/ui/theme';

const RESULT: Record<Outcome, string> = { feito: 'Treino feito', nao: 'Não aconteceu', aguardando: 'Ainda vai acontecer', desconhecido: 'Sem registro' };

/** Como o Pyre lê a pessoa: seis leituras, sem nota geral, com a origem e o limite de cada uma. */
export default function Cerebro() {
  const now = useNow();
  const { input } = useBrain(now.date, now.min);
  const settings = useStore((s) => s.data.settings.main);
  const [clearing, setClearing] = useState(false);
  if (!input || !settings) return null;
  const axes = readState(input);
  const past = [...input.decisions].sort((a, b) => b.at - a.at);
  const clear = () => { past.forEach((d) => useStore.getState().remove('decisions', d.id)); setClearing(false); useStore.getState().showToast('Memória apagada.'); };
  return <Screen>
    <TopBar scene="pulso" title="Como o Pyre te lê" note="Só com o que você anotou" onBack={() => goBack('/inicio')} />
    <View style={{ gap: 12 }}>{axes.map((a, n) => <Reveal key={a.key} i={n}><Card style={{ gap: 12 }}>
      <View><Muted size={14}>{a.label}</Muted><Txt size={26} weight="display">{a.reading}</Txt></View>
      <Facts items={a.facts} />
      <View style={{ gap: 6 }}><Bar value={a.of ? a.have / a.of : 0} /><Muted size={13} num>{a.have ? `${a.have} de ${a.of} registros para ler bem` : 'Ainda sem registros'}</Muted></View>
      <Muted size={13}>{a.limit}</Muted>
    </Card></Reveal>)}</View>

    <Section title="O que você escolheu" right={past.length ? <Button title="Apagar" variant="ghost" small onPress={() => setClearing(true)} /> : null} />
    {past.length ? past.slice(0, 12).map((d) => { const r = outcomeOf(d, input); return <Row key={d.id} style={{ minHeight: 60, gap: 12, borderBottomWidth: 1, borderColor: colors.border }}>
      <View style={{ flex: 1 }}><Txt weight="semibold" size={16}>{d.label ?? 'Dispensou a sugestão'}</Txt><Muted size={13} num>{fullDate(d.date)}</Muted></View>
      {r ? <Muted size={13}>{RESULT[r]}</Muted> : null}
    </Row>; }) : <PyreEmpty move="procurar">Suas escolhas aparecem aqui, com o que aconteceu depois.</PyreEmpty>}
    <Gap h={12} /><Muted size={13}>O Pyre usa isso para pôr primeiro o que funciona com você. Guarda por 90 dias.</Muted>

    <Section title="Controle" />
    <Row style={{ gap: 14, paddingVertical: 12 }}>
      <View style={{ flex: 1 }}><Txt>Sugestões do dia</Txt><Muted size={13}>Desligadas, o plano fica como está. Avisos de segurança continuam.</Muted></View>
      <Toggle label="Sugestões do dia" value={settings.brain !== false} onChange={(v) => void useStore.getState().put('settings', { ...settings, brain: v })} />
    </Row>
    {(settings.focusUntil ?? '') >= now.date ? <Row style={{ gap: 14, paddingVertical: 12 }}>
      <View style={{ flex: 1 }}><Txt>Treinos curtos</Txt><Muted size={13} num>Até {fullDate(settings.focusUntil!)}</Muted></View>
      <Button title="Encerrar" variant="outline" small onPress={() => void useStore.getState().put('settings', { ...settings, focusUntil: undefined })} />
    </Row> : null}
    <Muted size={13}>O PYRE organiza sua rotina. Não faz diagnóstico nem substitui médico, nutricionista ou professor.</Muted>
    <Sheet visible={clearing} onClose={() => setClearing(false)}>
      <Txt size={22} weight="semibold">Apagar o que o Pyre aprendeu?</Txt><Gap h={8} /><Muted>Suas escolhas saem do aparelho e da conta. Treinos, refeições e sono continuam.</Muted>
      <Gap h={16} /><Button title="Apagar" variant="danger" onPress={clear} /><Gap h={10} /><Button title="Cancelar" variant="light" onPress={() => setClearing(false)} />
    </Sheet>
  </Screen>;
}
