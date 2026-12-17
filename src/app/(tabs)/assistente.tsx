import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { answer, permission, type Answer, type Access, type Proposal } from '@/engines/assistant';
import { nutrientsOf } from '@/engines/dietSwap';
import { applyProposal } from '@/integration/localAssistant';
import { dayContext } from '@/integration/aiContext';
import { fn } from '@/integration/api';
import { getState, useStore } from '@/state/store';
import type { DayPlan } from '@/state/models';
import { nowBlock } from '@/engines';
import { hm, nowMin, todayISO } from '@/state/time';
import { Bar, Button, Card, Field, Icon, IconButton, Muted, Row, Screen, Sheet, Txt } from '@/ui/components';
import { useDayPlan, useNow } from '@/ui/hooks';
import { Mascot, type MascotState } from '@/ui/Mascot';
import { Reveal } from '@/ui/motion';
import { colors, font } from '@/ui/theme';

const examples = {
  geral: 'Como foi minha evolução nos últimos 30 dias?',
  treino: 'Hoje só tenho 40 minutos para treinar.',
  dieta: 'Comi dois ovos, um pão francês e tomei café.',
  estudos: 'Tenho uma prova de cálculo na sexta-feira.',
  sono: 'Dormi mal e estou muito cansado.',
  agenda: 'Reorganize meu dia porque surgiu uma reunião às 15h.',
};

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
  const { date, min } = useNow();
  const plan = useDayPlan(date);
  const next = nowBlock(plan?.blocks ?? [], min, 1440);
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
  const expression: MascotState = error ? 'error' : saving ? 'loading' : latest?.thinking ? 'thinking'
    : input.trim() ? 'reading' : pending ? 'confirmation' : latest?.result ? 'success'
    : latest?.fallback && !latest.online ? 'offline' : latest ? 'speaking' : 'curious';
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
    if (reply.fallback && session) {
      if (session.emailVerified === false) setTurns(list => list.map(t => t.key === turn.key ? { ...t, thinking: false, text: 'Confirme seu e-mail para usar o assistente online.' } : t));
      else void askOnline(turn, turns);
    }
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
          {latest && <Mascot state={expression} size={46} />}
          <View style={{ flex: 1 }}><Txt size={21} weight="bold">Assistente</Txt><Muted size={13}>{access}</Muted></View>
          <IconButton name="options-outline" label="Autonomia e privacidade" onPress={saving ? undefined : () => setPreferences(true)} />
        </Row>
        <ScrollView ref={scroll} keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => { if (latest) scroll.current?.scrollToEnd({ animated: false }); }}
          contentContainerStyle={{ padding: 18, gap: 14 }}>
          {!latest && <>
            <View style={{ alignItems: 'center', paddingVertical: 16, gap: 14 }}>
              <Mascot state={expression} size={94} />
              <Txt center weight="bold" size={26}>O que mudou no seu dia?</Txt>
              <Muted center size={14}>Registros e horários são feitos no aparelho. Outras perguntas vão ao assistente online com um resumo do dia, sem nome nem e-mail.</Muted>
            </View>
            {next.block && <Row style={{ gap: 12, paddingVertical: 10 }}>
              <Txt num weight="bold">{hm(next.block.start)}</Txt>
              <View style={{ flex: 1 }}>
                <Muted size={12}>{next.state === 'agora' ? 'Agora' : 'Próxima atividade'}</Muted>
                <Txt weight="medium">{next.block.title}</Txt>
              </View>
              <Muted num>{next.block.durationMin} min</Muted>
            </Row>}
            {Object.entries(examples).filter(([key]) => key === 'geral' || modules?.[key as keyof typeof modules]).map(([, example]) => (
              <Pressable key={example} accessibilityRole="button" accessibilityLabel={example} onPress={() => setInput(example)}
                style={({ pressed }) => ({ paddingVertical: 12, borderTopWidth: 1, borderColor: colors.border, opacity: pressed ? 0.65 : 1 })}>
                <Row style={{ gap: 10 }}><Txt style={{ flex: 1 }}>{example}</Txt><Icon name="arrow-up-outline" size={18} color={colors.textMuted} /></Row>
              </Pressable>
            ))}
          </>}
          {turns.map((turn) => (
            <Reveal key={turn.key}>
              <View style={{ gap: 10 }}>
                <View style={{ alignSelf: 'flex-end', maxWidth: '88%', padding: 14, backgroundColor: colors.surface3, borderRadius: 18 }}>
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
                ? <Button title="Revisar permissões" onPress={() => setPreferences(true)} />
                : <Button title="Confirmar registro" loading={saving} disabled={!valid} onPress={() => commit(pending.kind === 'meal' ? { kind: 'meal', items: portions } : pending, latest, true)} />}
              <Button variant="outline" disabled={saving} title="Descartar" onPress={() => finish('Proposta descartada.')} />
            </View>
          </Card>}
          {!!error && <Txt accessibilityRole="alert">{error}</Txt>}
        </ScrollView>
        <Row style={{ gap: 8, marginHorizontal: 14, marginBottom: 16, padding: 6, paddingLeft: 16, backgroundColor: colors.surface3, borderRadius: 28 }}>
          <TextInput accessibilityLabel="Mensagem para o assistente" value={input} onChangeText={setInput} maxLength={500}
            placeholder="Escreva seu pedido" placeholderTextColor={colors.textMuted} returnKeyType="send"
            onSubmitEditing={() => ask(input)} style={{ flex: 1, minWidth: 0, fontSize: 16, height: 44, color: colors.text, fontFamily: font.regular }} />
          <Pressable disabled={!input.trim() || saving} accessibilityRole="button" accessibilityLabel="Enviar pedido"
            onPress={() => ask(input)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: input.trim() ? colors.accent : colors.borderStrong, borderRadius: 22 }}>
            <Icon name="arrow-up" />
          </Pressable>
        </Row>
      </KeyboardAvoidingView>
      <Sheet visible={preferences} onClose={() => setPreferences(false)}>
        <ScrollView contentContainerStyle={{ gap: 14 }}>
          <Row><Txt size={20} weight="bold" style={{ flex: 1 }}>Autonomia</Txt><IconButton label="Fechar painel" name="close" onPress={() => setPreferences(false)} /></Row>
          {(Object.keys(levels) as Access[]).map(level => (
            <Pressable key={level} accessibilityRole="radio" accessibilityState={{ selected: access === level }}
              onPress={() => { setAccess(level); setPreferences(false); }} style={{ gap: 6, paddingVertical: 8 }}>
              <Row style={{ gap: 12 }}><Icon name={level === access ? 'radio-button-on' : 'radio-button-off'} /><Txt weight="semibold">{level}</Txt></Row>
              <Muted>{levels[level]}</Muted>
            </Pressable>
          ))}
          <Muted size={14}>Até 20 pedidos ficam nesta sessão. Apenas os registros salvos entram na sincronização da conta. Ao reabrir o app, o modo volta a Analista.</Muted>
          <Button variant="outline" title="Limpar conversa" onPress={() => { setTurns([]); setInput(''); setGrams([]); setError(''); setPreferences(false); }} />
        </ScrollView>
      </Sheet>
    </Screen>
  );
}
