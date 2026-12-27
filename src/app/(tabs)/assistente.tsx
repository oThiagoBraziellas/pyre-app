import React, { useContext, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { answer, permission, type Answer, type Access, type Proposal } from '@/engines/assistant';
import { nutrientsOf } from '@/engines/dietSwap';
import { applyProposal } from '@/integration/localAssistant';
import { dayContext } from '@/integration/aiContext';
import { fn } from '@/integration/api';
import { getState, useStore } from '@/state/store';
import type { DayPlan, ModuleKey } from '@/state/models';
import { nowMin, todayISO } from '@/state/time';
import { Bar, Button, Card, Field, Icon, IconButton, Muted, Row, Screen, Sheet, Txt } from '@/ui/components';
import { useDayPlan, useNow } from '@/ui/hooks';
import { PyreFace, PyreHero } from '@/ui/mascot';
import { Reveal } from '@/ui/motion';
import { BarSpace } from '@/ui/layout/bar';
import { colors, font, radius } from '@/ui/theme';

/** Só exemplos das áreas ligadas. */
const examples: [string, ModuleKey?][] = [
  ['Como foi minha evolução nos últimos 30 dias?'],
  ['Hoje só tenho 40 minutos para treinar.', 'treino'],
  ['Comi dois ovos, um pão francês e tomei café.', 'dieta'],
  ['Tenho uma prova de cálculo na sexta-feira.', 'estudos'],
  ['Dormi mal e estou com cansaço.', 'sono'],
  ['Surgiu uma reunião hoje às 15h. O que muda?', 'agenda'],
];

const NAMES: Record<Access, string> = { Analista: 'Só consultar', Copiloto: 'Registrar com confirmação', Autônomo: 'Água sem confirmar' };
const levels: Record<Access, string> = {
  Analista: 'Consulta e explica os registros. Sem alterações.',
  Copiloto: 'Só grava após você conferir e confirmar cada proposta.',
  Autônomo: 'Autoriza apenas água sem nova confirmação, com um pedido exato como “Bebi 250 ml de água”. Outras ações exigem confirmação.',
};

type Turn = Answer & { question: string; date: string; plan?: DayPlan; result?: string; online?: boolean; thinking?: boolean; key: string };

export default function Assistant() {
  const owner = useStore(s => s.auth?.userId);
  return <Conversation key={owner ?? 'offline'} />;
}

function Conversation() {
  const bar = useContext(BarSpace);
  const { date } = useNow();
  useDayPlan(date);
  const modules = useStore(s => s.data.settings.main?.modules);
  const [access, setAccess] = useState<Access>('Analista');
  const [preferences, setPreferences] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState('');
  const [grams, setGrams] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const latest = turns[turns.length - 1];
  const pending = latest?.result ? undefined : latest?.proposal;
  const portions = pending?.kind === 'meal' ? pending.items.map((item, i) => ({ ...item, grams: Number(grams[i]?.replace(',', '.')) })) : [];
  const valid = portions.every(item => item.grams >= 1 && item.grams <= 5000);
  const totals = nutrientsOf(portions);
  const finish = (result: string) => {
    setError('');
    setTurns(list => list.map((turn, i) => i === list.length - 1 ? { ...turn, result, plan: undefined } : turn));
  };

  async function commit(action: Proposal, turn: Turn, confirmed: boolean) {
    if (saving || turn.result) return;
    setSaving(true);
    setError('');
    try {
      finish(await applyProposal(action, access, confirmed, turn.date, turn.plan));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível concluir. Consulte o registro.');
    } finally {
      setSaving(false);
    }
  }

  function ask(text: string) {
    const question = text.trim();
    if (!question || saving) return;
    const date = todayISO();
    const data = getState().data;
    const reply = answer(question, { date, minute: nowMin(), data });
    const turn: Turn = { ...reply, key: `${Date.now()}-${Math.random()}`, text: reply.fallback && getState().auth ? 'Pensando…' : reply.text, thinking: !!reply.fallback && !!getState().auth, question, date, plan: reply.proposal?.kind === 'focus' ? data.blocks[date] : undefined };
    setGrams(reply.proposal?.kind === 'meal' ? reply.proposal.items.map(i => String(i.grams)) : []);
    setTurns(list => [...list.slice(-19).map(t => ({ ...t, plan: undefined })), turn]);
    setInput('');
    setError('');
    if (turn.proposal && permission(access, turn.proposal) === 'auto') void commit(turn.proposal, turn, false);
    const session = getState().auth;
    if (reply.fallback && session) void askOnline(turn, turns);
  }

  async function askOnline(turn: Turn, previous: Turn[]) {
    const mark = (patch: Partial<Turn>) => setTurns(list => list.map(t => t.key === turn.key ? { ...t, ...patch } : t));
    const history = previous.slice(-3).flatMap(t => [{ role: 'user' as const, text: t.question }, { role: 'assistant' as const, text: t.text }]);
    try {
      const r = await fn.assistant(turn.question, dayContext(getState().data, turn.date, nowMin()), history);
      mark({ text: r.reply, thinking: false, online: true });
    } catch (e) {
      mark({ thinking: false, text: `${e instanceof Error ? e.message : 'O assistente online não respondeu.'} Aqui no aparelho consigo registrar água e refeições, mostrar sua evolução e encaixar treino, estudo ou reunião.` });
    }
  }

  return (
    <Screen scroll={false} padded={false}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, width: '100%', maxWidth: 740, alignSelf: 'center' }}>
        <Row style={{ paddingHorizontal: 18, paddingVertical: 12, gap: 12 }}>
          <PyreFace size={52} mood={turns[turns.length - 1]?.thinking ? 'pensando' : input ? 'escuta' : 'feliz'} />
          <View style={{ flex: 1 }}><Txt size={18} weight="semibold">Pyre</Txt><Muted size={13}>{NAMES[access]}</Muted></View>
          <IconButton name="options-outline" label="Permissões do assistente" onPress={saving ? undefined : () => setPreferences(true)} />
        </Row>
        <ScrollView ref={scroll} keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => { if (latest) scroll.current?.scrollToEnd({ animated: false }); }}
          contentContainerStyle={{ padding: 18, gap: 14 }}>
          {!latest && <>
            <View style={{ paddingBottom: 20, gap: 8 }}>
              <PyreHero mood="feliz" size={190} style={{ alignSelf: 'center' }} />
              <Txt weight="semibold" size={20}>O que mudou no seu dia?</Txt>
              <Muted size={14}>Registros e horários são feitos no aparelho. Outras perguntas vão ao assistente online com um resumo do dia, sem nome nem e-mail.</Muted>
            </View>
            {examples.filter(([, area]) => !area || modules?.[area]).map(([example]) => (
              <Pressable key={example} accessibilityRole="button" accessibilityLabel={example} onPress={() => setInput(example)}
                style={({ pressed }) => ({ paddingVertical: 14, borderTopWidth: 1, borderColor: colors.border, opacity: pressed ? 0.65 : 1 })}>
                <Row style={{ gap: 10 }}><Txt style={{ flex: 1 }}>{example}</Txt><Icon name="arrow-up-outline" size={18} color={colors.textMuted} /></Row>
              </Pressable>
            ))}
          </>}
          {turns.map((turn) => (
            <Reveal key={turn.key}>
              <View style={{ gap: 10 }}>
                <View style={{ alignSelf: 'flex-end', maxWidth: '88%', paddingHorizontal: 14, paddingVertical: 10, backgroundColor: colors.surface3, borderRadius: radius.lg }}>
                  <Txt>{turn.question}</Txt>
                </View>
                <Txt accessibilityLiveRegion="polite" size={16} color={turn.thinking ? colors.textMuted : colors.text}>{turn.text}</Txt>
                {turn.bars?.map(bar => <View key={bar.label} style={{ gap: 5 }}>
                  <Muted num>{bar.label} · {Math.round(100 * bar.value)}%</Muted><Bar value={bar.value} />
                </View>)}
                {turn.result && <Txt weight="semibold">{turn.result}</Txt>}
                {turn === latest && turn.route && <Button variant="outline" title={turn.label!} onPress={() => router.push(turn.route!)} />}
              </View>
            </Reveal>
          ))}
          {pending && <Card>
            <View style={{ gap: 10 }}>
              {portions.map((item, i) => (
                <Row key={i} style={{ gap: 10 }}>
                  <Txt style={{ flex: 1 }}>{item.food.name}</Txt>
                  <View style={{ width: 90 }}><Field label={item.food.name + ' em gramas'} keyboardType="decimal-pad" value={grams[i]}
                    onChangeText={v => setGrams(values => values.map((old, n) => n === i ? v : old))} /></View>
                  <Muted>g</Muted>
                </Row>
              ))}
              {portions.length > 0 && <Txt weight="semibold" num>{valid ? `TACO · ${totals.kcal} kcal · ${totals.proteinG} g de proteína` : 'Informe de 1 a 5.000 g por alimento.'}</Txt>}
              {access === 'Analista'
                ? <Button title="Permitir registros" onPress={() => setPreferences(true)} />
                : <Button title="Confirmar registro" loading={saving} disabled={!valid} onPress={() => commit(pending.kind === 'meal' ? { kind: 'meal', items: portions } : pending, latest, true)} />}
              <Button variant="outline" disabled={saving} title="Descartar" onPress={() => finish('Proposta descartada.')} />
            </View>
          </Card>}
          {!!error && <Txt accessibilityRole="alert">{error}</Txt>}
        </ScrollView>
        <Row style={{ gap: 8, marginHorizontal: 14, marginBottom: bar ? bar - 4 : 16, padding: 6, paddingLeft: 16, backgroundColor: colors.surface3, borderRadius: radius.lg }}>
          <TextInput testID="composer" accessibilityLabel="Mensagem para o assistente" value={input} onChangeText={setInput} maxLength={500}
            placeholder="Escreva seu pedido" placeholderTextColor={colors.textMuted} returnKeyType="send"
            onSubmitEditing={() => ask(input)} style={{ flex: 1, minWidth: 0, fontSize: 16, height: 44, color: colors.text, fontFamily: font.regular }} />
          <Pressable disabled={!input.trim() || saving} accessibilityRole="button" accessibilityLabel="Enviar pedido"
            onPress={() => ask(input)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: input.trim() ? colors.text : 'transparent', borderRadius: radius.md }}>
            <Icon name="arrow-up" color={input.trim() ? colors.onLight : colors.textDim} />
          </Pressable>
        </Row>
      </KeyboardAvoidingView>
      <Sheet visible={preferences} onClose={() => setPreferences(false)}>
        <ScrollView contentContainerStyle={{ gap: 14 }}>
          <Row><Txt size={20} weight="semibold" style={{ flex: 1 }}>O que o assistente pode fazer</Txt><IconButton label="Fechar painel" name="close" onPress={() => setPreferences(false)} /></Row>
          {(Object.keys(levels) as Access[]).map(level => (
            <Pressable key={level} accessibilityRole="radio" aria-selected={access === level}
              onPress={() => { setAccess(level); setPreferences(false); }} style={{ gap: 6, paddingVertical: 8 }}>
              <Row style={{ gap: 12 }}><Icon name={level === access ? 'radio-button-on' : 'radio-button-off'} /><Txt weight="semibold">{NAMES[level]}</Txt></Row>
              <Muted>{levels[level]}</Muted>
            </Pressable>
          ))}
          <Muted size={14}>Até 20 pedidos ficam nesta sessão. Apenas os registros salvos entram na sincronização da conta. Ao reabrir o app, volta para “Só consultar”.</Muted>
          <Button variant="outline" title="Limpar conversa" onPress={() => { setTurns([]); setInput(''); setGrams([]); setError(''); setPreferences(false); }} />
        </ScrollView>
      </Sheet>
    </Screen>
  );
}
