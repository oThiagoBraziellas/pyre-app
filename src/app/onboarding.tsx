import React, { useEffect, useRef, useState } from "react";
import { Mascot } from '@/ui/Mascot';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from 'expo-router';
import { projectWeight } from '@/engines';
import type { ActivityLevel, Goal, Weekday } from '@/engines/types';
import { seedFromOnboarding } from '@/state/plan';
import type { Profile, TrainingType } from '@/state/models';
import { getMeta, setMeta } from '@/state/db';
import { getState } from '@/state/store';
import { DRAFT_KEY, MODULES, initialSetup, restoreSetup, routine, validTime as time, type Setup } from '@/state/setup';
import { parseHM, fmt1, dur } from '@/state/time';
import { LineChart } from '@/ui/charts';
import { Button, Card, Field, Icon, IconButton, IconName, Muted, ProgressTop, Row, Txt, useTapFeedback } from '@/ui/components';
import { MuscleMap } from '@/ui/MuscleMap';
import { colors } from '@/ui/theme';
import { Reveal } from '@/ui/motion';

const GOALS: [Goal, string][] = [['hipertrofia', 'Hipertrofia'], ['perda', 'Perder gordura'], ['manutencao', 'Manter o peso'], ['performance', 'Performance']];
const TYPES: [TrainingType, string, IconName][] = [['musculacao', 'Musculação', 'barbell-outline'], ['corrida', 'Corrida', 'walk-outline'], ['esportes', 'Preparo para esportes', 'football-outline']];
const LEVELS: [ActivityLevel, string][] = [['sedentario', 'Sedentário'], ['leve', 'Leve'], ['moderado', 'Moderado'], ['alto', 'Alto'], ['atleta', 'Atleta']];
const DAYS: [Weekday, string][] = [[1, 'Seg'], [2, 'Ter'], [3, 'Qua'], [4, 'Qui'], [5, 'Sex'], [6, 'Sáb'], [0, 'Dom']];

const num = (s: string) => Number(s.replace(',', '.'));
const inRange = (s: string, min: number, max: number) =>
  /^\d+([.,]\d+)?$/.test(s.trim()) && num(s) >= min && num(s) <= max;
export default function Onboarding() {
  const { module } = useLocalSearchParams<{ module?: string }>();
  const [initial, setInitial] = useState<Setup>();
  const [failed, setFailed] = useState(false);
  const load = async () => {
    setFailed(false);
    try {
      const saved = await getMeta(DRAFT_KEY);
      const { data } = getState();
      const defaults = initialSetup(data.profile.me, data.settings.main);
      const draft = saved ? restoreSetup(defaults, JSON.parse(saved)) : defaults;
      if (!saved && (module === 'treino' || module === 'dieta')) {
        draft.modules = { ...draft.modules, [module]: true };
        draft.step = 1;
      }
      setInitial(draft);
    } catch {
      setFailed(true);
    }
  };
  useEffect(() => { void load(); }, []);
  if (initial) return <Conversation initial={initial} />;
  return <SafeAreaView style={{ flex: 1, padding: 24, justifyContent: 'center', gap: 16 }}>
    <Txt>{failed ? 'Não foi possível recuperar seu progresso.' : 'Abrindo sua conversa…'}</Txt>
    {failed && <Button title="Tentar novamente" onPress={load} />}
  </SafeAreaView>;
}

function Conversation({ initial }: { initial: Setup }) {
  const tap = useTapFeedback();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const { step, modules, name, sex, age, height, weight, goal, target, type, muscles,
    days, restr, trainAt, studyAt, level } = draft;
  const update = <K extends keyof Setup,>(key: K) => (value: Setup[K]) => {
    setError('');
    setDraft(prev => ({ ...prev, [key]: value }));
  };
  useEffect(() => {
    void setMeta(DRAFT_KEY, JSON.stringify(draft)).catch(() => setError('Falha ao salvar o rascunho neste aparelho.'));
  }, [draft]);

  const advance = () => update('step')(step + 1);
  function choices<T extends string>(items: [T, string, IconName?][], select: (v: T) => void) {
    return items.map(([id, label, icon]) => (
      <Pressable key={id} accessibilityLabel={label} accessibilityRole="button" onPress={() => { tap(); select(id); advance(); }}
        style={({ pressed }) => ({ backgroundColor: pressed ? colors.borderStrong : colors.surface3,
          borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 })}>
        {icon && <Icon name={icon} />}
        <Txt weight="medium" style={{ flex: 1 }}>{label}</Txt>
        <Icon name="chevron-forward" size={16} color={colors.textMuted} />
      </Pressable>
    ));
  }

  type Turn = {
    kind?: 'modules' | 'target' | 'days' | 'muscles' | 'restr' | 'summary';
    hide?: boolean;
    ask: string; answer: string; options?: React.ReactNode; invalid?: string;
    field?: [string, (v: string) => void, string, ('numeric' | 'decimal-pad')?];
  };
  const physical = modules.treino || modules.dieta;
  const active = MODULES.filter(([key]) => modules[key]).map(([, title]) => title);
  const preview = routine(draft, getState().data.settings.main);
  const all: Turn[] = [
    { ask: 'Como posso te chamar?', answer: name.trim(), field: [name, update('name'), 'Seu nome'],
      invalid: name.trim() ? '' : 'Digite seu nome para começar.' },
    { kind: 'modules', ask: 'O que você quer acompanhar?', answer: active.join(' · '),
      invalid: active.length ? '' : 'Escolha ao menos um módulo.' },
    { hide: !physical, ask: `${name.trim()}, qual é seu principal objetivo?`, answer: GOALS.find(([g]) => g === goal)![1], options: choices(GOALS, update('goal')) },
    { hide: !physical, ask: 'Qual sexo devo usar no cálculo do gasto energético?', answer: sex === 'M' ? 'Masculino' : 'Feminino',
      options: choices<'M' | 'F'>([['M', 'Masculino'], ['F', 'Feminino']], update('sex')) },
    { ask: 'Quantos anos você tem?', answer: age + ' anos', field: [age, update('age'), 'Idade em anos', 'numeric'],
      invalid: inRange(age, 18, 100) && Number.isInteger(num(age)) ? '' : 'Informe a idade em anos completos, de 18 a 100. O PYRE é para maiores de 18 anos.' },
    { hide: !physical, ask: 'Qual é sua altura? Se preferir, deixe em branco.', answer: height.trim() ? height + ' cm' : 'Prefiro não informar', field: [height, update('height'), 'Altura em cm (opcional)', 'decimal-pad'],
      invalid: !height.trim() || inRange(height, 120, 230) ? '' : 'Use centímetros, entre 120 e 230, ou deixe em branco.' },
    { hide: !physical, ask: 'Quanto você pesa hoje? Também é opcional.', answer: weight.trim() ? weight + ' kg' : 'Prefiro não informar', field: [weight, update('weight'), 'Peso em kg (opcional)', 'decimal-pad'],
      invalid: !weight.trim() || inRange(weight, 35, 250) ? '' : 'Informe um peso de 35 a 250 kg, ou deixe em branco.' },
    { kind: 'target', hide: !physical || !weight.trim(), ask: 'Qual peso você quer alcançar?', answer: target.trim() ? target + ' kg' : 'Sem meta de peso', field: [target, update('target'), 'Meta em kg (opcional)', 'decimal-pad'],
      invalid: !target.trim() || inRange(target, 35, 250) ? '' : 'Informe uma meta de 35 a 250 kg, ou deixe em branco.' },
    { hide: !modules.treino, ask: 'Qual treino você prefere?', answer: TYPES.find(([t]) => t === type)![1], options: choices(TYPES, update('type')) },
    { kind: 'muscles', hide: !modules.treino || type !== 'musculacao', ask: 'Quais músculos quer priorizar?', answer: muscles.join(' · ') || 'Sem preferência' },
    { kind: 'days', hide: !modules.treino, ask: 'Em quais dias você quer treinar?', answer: DAYS.filter(([d]) => days.includes(d)).map(([, l]) => l).join(' · '),
      invalid: days.length ? '' : 'Selecione pelo menos um dia.' },
    { hide: !physical, ask: 'Fora dos treinos, como é seu nível de atividade?', answer: LEVELS.find(([l]) => l === level)![1], options: choices(LEVELS, update('level')) },
    { kind: 'restr', hide: !physical, ask: 'Tem alguma restrição de treino ou alimentação?', answer: restr.trim() || 'Sem restrições', field: [restr, update('restr'), 'Escreva aqui'] },
    { hide: !modules.treino, ask: 'Que horas você costuma treinar?', answer: trainAt, field: [trainAt, update('trainAt'), '19:00'], invalid: time(trainAt) ? '' : 'Use um horário de 00:00 a 23:59.' },
    { hide: !modules.estudos, ask: 'Que horas quer estudar?', answer: studyAt, field: [studyAt, update('studyAt'), '20:45'], invalid: time(studyAt) ? '' : 'Use um horário de 00:00 a 23:59.' },
    { kind: 'summary', ask: `${name.trim()}, confira sua rotina`, answer: '', invalid: preview.error },
  ];
  const turns = all.filter(t => !t.hide);
  const current = turns[step] ?? turns[0];
  const projection = inRange(weight, 35, 250) && inRange(target, 35, 250) && turns.some(t => t.kind === 'target') && step > turns.findIndex(t => t.kind === 'target') ? projectWeight(num(weight), num(target)).map(p => p.weightKg) : [];
  const back = () => {
    if (saving) return;
    setError('');
    if (step) update('step')(step - 1);
    else if (router.canGoBack()) router.back();
    else router.replace('/welcome');
  };
  const send = async () => {
    if (saving) return;
    if (current.invalid) return setError(current.invalid);
    if (step < turns.length - 1) return advance();
    const unfinished = turns.findIndex(t => !!t.invalid);
    if (unfinished >= 0) return update('step')(unfinished);
    const previous = getState().data.profile.me;
    const profile: Profile = {
      bodyKnown: false, ...previous,
      id: 'me', name: name.trim(), ageYears: num(age),
      ...(physical ? {
        sex, goal, level,
        heightCm: height.trim() ? num(height) : sex === 'F' ? 162 : 175,
        weightKg: weight.trim() ? num(weight) : sex === 'F' ? 62 : 75,
        targetWeightKg: weight.trim() ? num(target.trim() || weight) : sex === 'F' ? 62 : 75,
        bodyKnown: !!(height.trim() && weight.trim()),
      } : {}),
      trainingType: type, priorityMuscles: type === 'musculacao' ? muscles : [], trainingDays: days.length ? days : initial.days, restrictions: restr.trim() || 'Sem restrições',
      trainingTimeMin: time(trainAt) ? parseHM(trainAt)! : previous?.trainingTimeMin ?? 1140,
      studyTimeMin: time(studyAt) ? parseHM(studyAt)! : previous?.studyTimeMin ?? 1245,
    };
    if (!preview.settings) return;
    setSaving(true);
    try {
      const state = getState();
      seedFromOnboarding(profile, preview.settings);
      await setMeta(DRAFT_KEY, null);
      if (state.auth || state.onboarded) {
        state.setOnboarded(true);
        router.replace('/hoje');
      } else router.push('/login');
    } catch {
      setError('Não foi possível concluir. Verifique o espaço livre e tente novamente.');
    } finally { setSaving(false); }
  };
  const bottom = () => scroll.current?.scrollToEnd({ animated: false });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ paddingHorizontal: 18, paddingTop: 12, gap: 12, alignItems: 'center' }}>
          <View style={{ width: '100%' }}><ProgressTop value={(step + 1) / (turns.length + 1)} /></View>
          <Reveal>
            <Mascot state={error ? 'error' : saving ? 'loading' : current.kind === 'summary' ? 'confirmation'
              : current.field?.[0] ? 'reading' : step === 0 ? 'curious' : 'listening'} />
          </Reveal>
        </View>
        <ScrollView style={step === 0 ? { flexGrow: 0 } : undefined} ref={scroll} onContentSizeChange={bottom} onLayout={bottom} keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 18, gap: 16 }}>
          {step === 0 && <Muted>Vou fazer algumas perguntas para montar sua rotina. Você pode voltar e ajustar suas respostas.</Muted>}
          {turns.slice(0, step).map((turn, i) => (
            <React.Fragment key={i}>
              <Txt size={16}>{turn.ask}</Txt>
              <View style={{ alignSelf: 'flex-end', backgroundColor: colors.text, borderRadius: 17, borderBottomRightRadius: 5,
                maxWidth: '86%', paddingHorizontal: 14, paddingVertical: 10 }}>
                <Txt color={colors.onPrimary} weight="semibold">{turn.answer}</Txt>
              </View>
              {turn.kind === 'target' && projection.length > 1 && (
                <Card>
                  <Txt weight="semibold">Projeção estimada</Txt>
                  <Muted size={13}>{projection.length - 1} semanas · simulação, não é previsão clínica</Muted>
                  <LineChart values={projection} startLabel={fmt1(num(weight))} endLabel={fmt1(num(target)) + ' kg'} />
                </Card>
              )}
            </React.Fragment>
          ))}
          <Reveal key={step}>
            <Txt accessibilityLiveRegion="polite" size={17} weight="medium">{current.ask}</Txt>
          </Reveal>
          {current.kind === 'modules' && <View style={{ gap: 6 }}>
            <Muted size={14}>A escolha muda sua tela Hoje. Você pode ajustar os módulos no perfil.</Muted>
            {MODULES.map(([key, title]) => (
              <Pressable key={key} accessibilityRole="checkbox" accessibilityLabel={title} aria-checked={modules[key]}
                onPress={() => { tap(); update('modules')({ ...modules, [key]: !modules[key] }); }}
                style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 13, borderBottomWidth: 1, borderColor: colors.border }}>
                <Txt weight="medium" style={{ flex: 1 }}>{title}</Txt>
                <Icon name={modules[key] ? 'checkmark-circle' : 'ellipse-outline'} color={modules[key] ? colors.text : colors.textMuted} />
              </Pressable>
            ))}
          </View>}
          {current.kind === 'summary' && <>
            <Card>
              <Txt weight="semibold">{active.join(' · ')}</Txt>
              {modules.treino && <Txt num style={{ marginTop: 10 }}>Treino às {trainAt} · {turns.find(t => t.kind === 'days')?.answer}</Txt>}
              {modules.estudos && <Txt num style={{ marginTop: 10 }}>Estudo às {studyAt} · 50 min por dia</Txt>}
              {modules.dieta && <Txt style={{ marginTop: 10 }}>Quatro refeições planejadas por dia</Txt>}
              <Muted size={13} style={{ marginTop: 12 }}>Os módulos selecionados ficam em Hoje. Fichas e registros existentes são preservados.</Muted>
            </Card>
            {modules.sono && <>
              <Txt weight="medium">Sono{preview.settings ? ' · ' + dur(preview.settings.sleepGoalMin) : ''}</Txt>
              <Row style={{ gap: 12 }}>
                <View style={{ flex: 1 }}><Muted>Dormir</Muted><Field label="Dormir" value={draft.bed} onChangeText={update('bed')} /></View>
                <View style={{ flex: 1 }}><Muted>Acordar</Muted><Field label="Acordar" value={draft.wake} onChangeText={update('wake')} /></View>
              </Row>
            </>}
            {modules.agenda && <>
              <Txt weight="medium">Horário de trabalho · opcional</Txt>
              <Row style={{ gap: 12 }}>
                <View style={{ flex: 1 }}><Field label="Início do trabalho" placeholder="Início" value={draft.workStart} onChangeText={update('workStart')} /></View>
                <View style={{ flex: 1 }}><Field label="Fim do trabalho" placeholder="Fim" value={draft.workEnd} onChangeText={update('workEnd')} /></View>
              </Row>
            </>}
            <Button title="Editar escolhas" variant="outline" onPress={() => update('step')(1)} disabled={saving} />
          </>}
          {current.options && <View style={{ gap: 8 }}>{current.options}</View>}
          {current.kind === 'muscles' && <>
            <Muted>Escolha até três ou continue sem preferência.</Muted>
            <MuscleMap selected={muscles} onToggle={m => update('muscles')(muscles.includes(m) ? muscles.filter(x => x !== m) : muscles.length < 3 ? [...muscles, m] : muscles)} />
          </>}
          {current.kind === 'days' && <Row style={{ gap: 4 }}>
            {DAYS.map(([d, label]) => {
              const on = days.includes(d);
              return <Pressable key={d} accessibilityRole="checkbox" accessibilityState={{ checked: on }}
                onPress={() => { tap(); setError(''); update('days')(on ? days.filter(x => x !== d) : [...days, d]); }}
                style={{ flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: 14, backgroundColor: on ? colors.accent : colors.surface3 }}>
                <Txt size={13} weight="semibold">{label}</Txt>
              </Pressable>;
            })}
          </Row>}
          {current.kind === 'restr' && <Button title="Sem restrições" variant="ghost" onPress={() => { update('restr')(''); advance(); }} />}
        </ScrollView>
        <View style={{ padding: 14, gap: 8 }}>
          {!!error && <Txt accessibilityRole="alert" size={14}>{error}</Txt>}
          <Row style={{ gap: 10 }}>
            <IconButton label="Voltar" name="chevron-back" onPress={back} />
            {current.field && <Row nativeID="pyre-composer" style={{ flex: 1, backgroundColor: colors.surface3, borderRadius: 27, padding: 5 }}>
              <TextInput nativeID="pyre-answer" key={step} autoComplete={step === 0 ? "name" : "off"} maxLength={step === 0 ? 120 : 300} accessibilityLabel={current.ask} autoFocus value={current.field[0]}
                onChangeText={v => { setError(''); current.field?.[1](v); }} placeholder={current.field[2]}
                keyboardType={current.field[3]} placeholderTextColor={colors.textMuted} returnKeyType="send" onSubmitEditing={() => { tap(); void send(); }}
                style={{ flex: 1, minWidth: 0, paddingHorizontal: 12, color: colors.text, fontSize: 16, height: 44 }} />
              <Pressable accessibilityRole="button" accessibilityLabel="Enviar" onPress={() => { tap(); void send(); }}
                style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, opacity: pressed ? 0.75 : 1, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center' })}>
                <Icon name="arrow-up" color={colors.bg} />
              </Pressable>
            </Row>}
            {!current.options && !current.field && <Button title={current.kind === 'summary' ? 'Confirmar rotina' : 'Continuar'} loading={saving} onPress={send} flex />}
          </Row>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
