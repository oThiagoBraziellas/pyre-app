import React, { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import type { Fact, Feeling, Option, Origin, Proposal, Signal } from '@/engines/brain';
import { decide } from '@/state/brain';
import { putWithUndo, useStore } from '@/state/store';
import { Button, Card, Chip, Gap, Icon, IconButton, Muted, Row, Sheet, Txt } from './components';
import { PyreFace, type Mood } from './mascot';
import { Reveal } from './motion';
import { colors, radius } from './theme';

const FROM: Record<Origin, string> = { informado: 'Você disse', registrado: 'Está anotado', estimado: 'Conta aproximada', inferido: 'Parece', desconhecido: 'Não sei' };
const DONE: Record<Option['act']['type'], string> = {
  manter: 'Plano mantido.', descansar: 'Descanso combinado. A sequência continua.', leve: 'Treino mais leve pronto.', curta: 'Versão curta pronta.', encaixar: 'Horário trocado.',
  mover: 'Treino no novo dia.', trocar: 'Ficha trocada.', barreira: 'Anotado. O próximo treino já vem ajustado.', foco: 'Treinos curtos até lá.', dia: 'Semana atualizada.', abrir: '',
};
const mood = (p: Proposal): Mood => p.mode === 'proteger' ? 'surpreso' : p.mode === 'perguntar' ? 'curioso' : p.pillar === 'sono' ? 'sono' : p.pillar === 'treino' ? 'forca' : 'feliz';

/** De onde veio cada coisa que o Pyre usou. */
export function Facts({ items }: { items: Fact[] }) {
  return <View style={{ gap: 10 }}>{items.map((f) => (
    <View key={f.text} style={{ borderLeftWidth: 3, borderColor: f.from === 'desconhecido' ? colors.borderStrong : colors.accent, paddingLeft: 12 }}>
      <Muted size={13}>{FROM[f.from]}</Muted><Txt size={15} num>{f.text}</Txt>
    </View>))}</View>;
}

/** A proposta do momento: uma ação principal, as outras saídas e o porquê. */
export function Sugestao({ proposal: p, date }: { proposal: Proposal; date: string }) {
  const [why, setWhy] = useState(false);
  const [more, setMore] = useState(false);
  const toast = useStore((s) => s.showToast);
  const choose = (o: Option | null) => {
    setWhy(false);
    void decide(p, o, date, !o ? 'Certo. Esta sugestão não volta nesta semana.' : DONE[o.act.type] || 'Escolha anotada.');
    if (o?.act.type === 'abrir') router.push(o.act.route);
  };
  const ask = p.mode === 'perguntar';
  const list = ask || more ? p.options : p.options.slice(0, 1);
  const rest = p.options.length - list.length;
  return <Reveal key={p.key}><View accessibilityLiveRegion="polite" style={{ borderRadius: radius.lg, backgroundColor: colors.surface2, padding: 16, marginBottom: 14, ...(p.mode === 'proteger' ? { borderWidth: 2, borderColor: colors.danger } : null) }}>
    <Row style={{ gap: 12, alignItems: 'flex-start' }}>
      <PyreFace mood={mood(p)} play size={64} />
      <View style={{ flex: 1, paddingTop: 4 }}>
        <Txt size={24} weight="display" accessibilityRole="header">{p.title}</Txt>
        <Muted size={15} num style={{ marginTop: 4 }}>{p.note}</Muted>
      </View>
      {p.priority > 1 ? <View style={{ margin: -10 }}><IconButton name="close" label="Dispensar sugestão" onPress={() => choose(null)} /></View> : null}
    </Row>
    {p.key === 'mal' ? <Button title="Ligar 192" icon="call" variant="danger" style={{ marginTop: 14 }} onPress={() => void Linking.openURL('tel:192').catch(() => toast('Ligue 192 pelo telefone.'))} /> : null}
    <View style={{ gap: 8, marginTop: 14 }}>
      {list.map((o, n) => <Button key={o.label} title={o.label} variant={n === 0 && !ask && p.mode !== 'proteger' ? 'primary' : 'outline'} onPress={() => choose(o)} />)}
    </View>
    <Row style={{ gap: 8, marginTop: 6, justifyContent: 'space-between' }}>
      <Button title="Por quê?" variant="ghost" small onPress={() => setWhy(true)} />
      {rest > 0 ? <Button title="Outras saídas" variant="ghost" small onPress={() => setMore(true)} /> : null}
    </Row>
    <Sheet visible={why} onClose={() => setWhy(false)}>
      <Txt size={26} weight="display">Por que esta sugestão</Txt>
      <Gap h={16} /><Facts items={[...p.why, ...(p.unknown ? [{ text: p.unknown, from: 'desconhecido' as const }] : [])]} />
      <Gap h={16} /><Muted size={13}>O que você ganha</Muted><Txt>{p.benefit}</Txt>
      <Gap h={18} /><Button title="Como o plano foi ajustado" variant="outline" onPress={() => { setWhy(false); router.push('/cerebro'); }} />
    </Sheet>
  </View></Reveal>;
}

const ENERGY: [1 | 2 | 3, string][] = [[1, 'Com cansaço'], [2, 'Normal'], [3, 'Com energia']];
const SIGNALS: [Signal, string, string][] = [['dor', 'Senti uma dor nova', 'Num movimento ou depois dele'], ['sono', 'Mal consigo ficar acordado', 'Sono que atrapalha dirigir ou treinar'], ['mal', 'Estou passando mal', 'Dor no peito, falta de ar, tontura forte']];
const TIME = [20, 30, 45, 60];

/** Como a pessoa está agora. Um toque resolve; o resto só aparece se ela quiser. */
export function ComoEstou({ date, first }: { date: string; /** ainda não respondeu hoje e é de manhã */ first: boolean }) {
  const now = useStore((s) => s.data.checkins[date]);
  const hasTraining = useStore((s) => !!s.data.blocks[date]?.blocks.some((b) => b.kind === 'treino' && b.status === 'pendente'));
  const [open, setOpen] = useState(false);
  const save = (patch: Partial<Feeling>, text = 'Anotado.') => putWithUndo('checkins', { ...now, id: date, ...patch }, text);
  const flip = <K extends keyof Feeling>(k: K, v: Feeling[K]) => save({ [k]: now?.[k] === v ? undefined : v });
  return <>
    {first ? <Card style={{ marginBottom: 12 }}>
      <Txt size={18} weight="semibold">Como você acordou?</Txt>
      <Row style={{ gap: 8, marginTop: 14 }}>
        {ENERGY.map(([value, label]) => <Pressable key={value} accessibilityRole="button" onPress={() => save({ energy: value })}
          style={({ pressed }) => ({ flex: 1, minHeight: 48, paddingHorizontal: 6, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? colors.borderStrong : colors.surface3 })}>
          <Txt size={14} weight="medium" center>{label}</Txt></Pressable>)}
      </Row>
    </Card> : null}
    <Pressable accessibilityRole="button" onPress={() => setOpen(true)} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 }}>
      <Icon name="chatbubble-outline" size={18} color={colors.textMuted} /><Txt size={15} weight="medium" style={{ flex: 1 }}>Algo mudou hoje?</Txt><Icon name="chevron-forward" size={18} color={colors.textDim} />
    </Pressable>
    <Sheet visible={open} onClose={() => setOpen(false)}>
      <Txt size={26} weight="display">Como está agora?</Txt>
      <Gap h={14} />
      <Row style={{ gap: 8, flexWrap: 'wrap' }}>{ENERGY.map(([v, l]) => <Chip key={v} label={l} active={now?.energy === v} onPress={() => flip('energy', v)} />)}<Chip label="Dia puxado" active={now?.strain === 3} onPress={() => flip('strain', 3)} /></Row>
      {hasTraining ? <><Gap h={18} /><Muted size={14}>Quanto tempo dá para treinar?</Muted><Gap h={8} />
        <Row style={{ gap: 8, flexWrap: 'wrap' }}>{TIME.map((m) => <Chip key={m} label={`${m} min`} active={now?.minutes === m} onPress={() => flip('minutes', m)} />)}</Row></> : null}
      <Gap h={18} />
      {SIGNALS.map(([v, l, note]) => <Pressable key={v} accessibilityRole="checkbox" aria-checked={now?.signal === v} onPress={() => { flip('signal', v); if (now?.signal !== v) setOpen(false); }}
        style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderColor: colors.border }}>
        <Icon name={now?.signal === v ? 'checkbox' : 'square-outline'} color={now?.signal === v ? colors.accent : colors.textMuted} /><View style={{ flex: 1 }}><Txt weight="semibold">{l}</Txt><Muted size={13}>{note}</Muted></View>
      </Pressable>)}
      <Gap h={14} /><Button title="Pronto" onPress={() => setOpen(false)} />
    </Sheet>
  </>;
}
