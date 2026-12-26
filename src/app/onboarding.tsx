import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import type { ActivityLevel, Goal, Weekday } from '@/engines/types';
import { getMeta, setMeta } from '@/state/db';
import type { Profile, TrainingType } from '@/state/models';
import { seedFromOnboarding } from '@/state/plan';
import { DRAFT_KEY, initialSetup, MODULES, routine, validTime, type Setup } from '@/state/setup';
import { getState } from '@/state/store';
import { parseHM } from '@/state/time';
import { Button, Chip, Field, Gap, Icon, IconButton, Muted, ProgressTop, Row, Section, Toggle, Txt } from '@/ui/components';
import { MuscleMap } from '@/ui/MuscleMap';
import { Reveal } from '@/ui/motion';
import { colors, radius } from '@/ui/theme';

const GOALS: [Goal, string][] = [['hipertrofia', 'Ganhar músculo'], ['perda', 'Perder gordura'], ['manutencao', 'Manter o peso'], ['performance', 'Render mais']];
const TYPES: [TrainingType, string][] = [['musculacao', 'Musculação'], ['corrida', 'Corrida'], ['esportes', 'Preparo para esportes']];
const LEVELS: [ActivityLevel, string][] = [['sedentario', 'Quase parado'], ['leve', 'Leve'], ['moderado', 'Moderado'], ['alto', 'Alto'], ['atleta', 'Atleta']];
const DAYS: [Weekday, string][] = [[1, 'Seg'], [2, 'Ter'], [3, 'Qua'], [4, 'Qui'], [5, 'Sex'], [6, 'Sáb'], [0, 'Dom']];
const STEPS = 4;

const num = (s: string) => Number(s.replace(',', '.'));
const inRange = (s: string, min: number, max: number) => /^\d+([.,]\d+)?$/.test(s.trim()) && num(s) >= min && num(s) <= max;

export default function Onboarding() {
  const [initial, setInitial] = useState<Setup>();
  const [failed, setFailed] = useState(false);
  const load = async () => {
    setFailed(false);
    try {
      const saved = await getMeta(DRAFT_KEY);
      const { data } = getState();
      const defaults = initialSetup(data.profile.me, data.settings.main);
      const draft = saved ? { ...defaults, ...JSON.parse(saved) } as Setup : defaults;
      setInitial({ ...draft, step: Math.min(Math.max(0, draft.step), STEPS - 1) });
    } catch { setFailed(true); }
  };
  useEffect(() => { void load(); }, []);
  if (initial) return <Wizard initial={initial} />;
  return <SafeAreaView style={{ flex: 1, padding: 24, justifyContent: 'center', gap: 16 }}>
    <Txt>{failed ? 'Não foi possível recuperar seu progresso.' : 'Abrindo…'}</Txt>
    {failed && <Button title="Tentar novamente" onPress={load} />}
  </SafeAreaView>;
}

function Options<T extends string>({ items, value, onChange }: { items: [T, string][]; value: T; onChange: (v: T) => void }) {
  return <View accessibilityRole="radiogroup" style={{ gap: 8 }}>{items.map(([id, label]) => {
    const on = id === value;
    return <Pressable key={id} accessibilityRole="radio" aria-checked={on} onPress={() => onChange(id)}
      style={{ minHeight: 56, paddingHorizontal: 18, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', backgroundColor: on ? colors.surface3 : colors.surface, borderWidth: 1.5, borderColor: on ? colors.accent : colors.surface }}>
      <Txt size={16} weight="medium" style={{ flex: 1 }}>{label}</Txt>
      {on ? <Icon name="checkmark" color={colors.accent} /> : null}
    </Pressable>;
  })}</View>;
}

function Labeled({ label, ...p }: { label: string } & React.ComponentProps<typeof Field>) {
  return <View style={{ flex: 1 }}><Muted size={14} style={{ marginBottom: 6 }}>{label}</Muted><Field label={label} {...p} /></View>;
}

function Wizard({ initial }: { initial: Setup }) {
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const { step, modules, name, sex, age, height, weight, goal, target, type, muscles, days, restr, trainAt, studyAt, level } = draft;
  const update = <K extends keyof Setup,>(key: K) => (value: Setup[K]) => { setError(''); setDraft((prev) => ({ ...prev, [key]: value })); };
  useEffect(() => {
    void setMeta(DRAFT_KEY, JSON.stringify(draft)).catch(() => setError('Falha ao salvar o rascunho neste aparelho.'));
  }, [draft]);
  useEffect(() => { scroll.current?.scrollTo({ y: 0, animated: false }); }, [step]);

  const preview = routine(draft, getState().data.settings.main);
  const invalid = [
    !name.trim() ? 'Diga como podemos te chamar.' : !MODULES.some(([k]) => modules[k]) ? 'Escolha ao menos uma área.' : '',
    '',
    !inRange(age, 18, 100) || !Number.isInteger(num(age)) ? 'Informe a idade em anos completos, de 18 a 100. O PYRE é para maiores de 18 anos.'
      : height.trim() && !inRange(height, 120, 230) ? 'Informe a altura em centímetros, de 120 a 230, ou deixe em branco.'
      : weight.trim() && !inRange(weight, 35, 250) ? 'Informe um peso de 35 a 250 kg, ou deixe em branco.'
      : weight.trim() && target.trim() && !inRange(target, 35, 250) ? 'Informe uma meta de 35 a 250 kg, ou deixe em branco.' : '',
    modules.treino && !days.length ? 'Escolha pelo menos um dia de treino.'
      : modules.treino && !validTime(trainAt) ? 'Confira o horário do treino. Use o formato 19:00.'
      : modules.estudos && !validTime(studyAt) ? 'Confira o horário de estudo. Use o formato 20:45.'
      : preview.error ?? '',
  ];

  const back = () => {
    if (saving) return;
    setError('');
    if (step) update('step')(step - 1);
    else if (router.canGoBack()) router.back();
    else router.replace('/welcome');
  };
  const next = async () => {
    if (saving) return;
    if (invalid[step]) return setError(invalid[step]);
    if (step < STEPS - 1) return update('step')(step + 1);
    const missing = invalid.findIndex(Boolean);
    if (missing >= 0) { update('step')(missing); return setError(invalid[missing]); }
    if (!preview.settings) return;
    const previous = getState().data.profile.me;
    const kg = weight.trim() ? num(weight) : sex === 'F' ? 62 : 75;
    const profile: Profile = {
      id: 'me', name: name.trim(), sex, ageYears: num(age),
      // Sem peso ou altura, as metas usam valores de referência e ficam marcadas como aproximadas.
      heightCm: height.trim() ? num(height) : sex === 'F' ? 162 : 175,
      weightKg: kg, targetWeightKg: weight.trim() && target.trim() ? num(target) : kg,
      bodyKnown: !!(height.trim() && weight.trim()),
      goal, level, trainingType: type, priorityMuscles: type === 'musculacao' ? muscles : [], trainingDays: days.length ? days : initial.days,
      restrictions: restr.trim() || 'Sem restrições',
      trainingTimeMin: validTime(trainAt) ? parseHM(trainAt)! : previous?.trainingTimeMin ?? 1140,
      studyTimeMin: validTime(studyAt) ? parseHM(studyAt)! : previous?.studyTimeMin ?? 1245,
    };
    setSaving(true);
    try {
      const state = getState();
      seedFromOnboarding(profile, preview.settings);
      await setMeta(DRAFT_KEY, null);
      if (state.auth || state.onboarded) { state.setOnboarded(true); router.replace('/hoje'); }
      else router.push('/login');
    } catch {
      setError('Não foi possível concluir. Verifique o espaço livre e tente novamente.');
    } finally { setSaving(false); }
  };

  const pages = [
    { title: 'Vamos montar seu dia', body: <>
      <Labeled label="Como podemos te chamar?" value={name} onChangeText={update('name')} placeholder="Seu nome" />
      <Section title="O que você quer acompanhar?" />
      {MODULES.map(([key, title]) => (
        <Row key={key} style={{ minHeight: 56, borderBottomWidth: 1, borderColor: colors.border }}>
          <Txt size={16} style={{ flex: 1 }}>{title}</Txt>
          <Toggle label={title} value={modules[key]} onChange={(v) => update('modules')({ ...modules, [key]: v })} />
        </Row>
      ))}
    </> },
    { title: 'Qual é o objetivo?', body: <>
      <Options items={GOALS} value={goal} onChange={update('goal')} />
      {modules.treino ? <><Section title="Treino principal" /><Options items={TYPES} value={type} onChange={update('type')} /></> : null}
      {modules.treino && type === 'musculacao' ? <>
        <Section title="Músculos em destaque" /><Muted style={{ marginBottom: 12 }}>Até três. Pode deixar em branco.</Muted>
        <MuscleMap selected={muscles} onToggle={(m) => update('muscles')(muscles.includes(m) ? muscles.filter((x) => x !== m) : muscles.length < 3 ? [...muscles, m] : muscles)} />
      </> : null}
    </> },
    { title: 'Sobre você', body: <>
      <Muted style={{ marginBottom: 18 }}>Serve só para estimar gasto de energia e proteína. Altura e peso são opcionais.</Muted>
      <Row style={{ gap: 8, marginBottom: 18 }}>
        {([['M', 'Masculino'], ['F', 'Feminino']] as const).map(([v, l]) => <Button key={v} title={l} variant={sex === v ? 'light' : 'ghost'} flex onPress={() => update('sex')(v)} />)}
      </Row>
      <Row style={{ gap: 12 }}>
        <Labeled label="Idade" value={age} onChangeText={update('age')} keyboardType="numeric" />
        <Labeled label="Altura (cm)" value={height} onChangeText={update('height')} keyboardType="decimal-pad" />
      </Row>
      <Gap h={14} />
      <Row style={{ gap: 12 }}>
        <Labeled label="Peso (kg)" value={weight} onChangeText={update('weight')} keyboardType="decimal-pad" />
        <Labeled label="Meta (kg)" value={target} onChangeText={update('target')} keyboardType="decimal-pad" />
      </Row>
      <Section title="Movimento fora do treino" />
      <Row style={{ gap: 8, flexWrap: 'wrap' }}>{LEVELS.map(([v, l]) => <Chip key={v} label={l} active={level === v} onPress={() => update('level')(v)} />)}</Row>
      {modules.dieta ? <><Gap h={24} /><Labeled label="Restrição alimentar (opcional)" value={restr} onChangeText={update('restr')} placeholder="Ex.: sem lactose" /></> : null}
    </> },
    { title: 'Sua rotina', body: <>
      {modules.treino ? <>
        <Muted size={14} style={{ marginBottom: 8 }}>Dias de treino</Muted>
        <Row style={{ gap: 4, marginBottom: 18 }}>
          {DAYS.map(([d, label]) => {
            const on = days.includes(d);
            return <Pressable key={d} accessibilityRole="checkbox" accessibilityLabel={label} aria-checked={on} onPress={() => update('days')(on ? days.filter((x) => x !== d) : [...days, d])}
              style={{ flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm, backgroundColor: on ? colors.accent : colors.surface3 }}>
              <Txt size={13} weight="semibold" color={on ? colors.onPrimary : colors.text}>{label}</Txt>
            </Pressable>;
          })}
        </Row>
      </> : null}
      <Row style={{ gap: 12 }}>
        {modules.treino ? <Labeled label="Hora do treino" value={trainAt} onChangeText={update('trainAt')} /> : null}
        {modules.estudos ? <Labeled label="Hora de estudar" value={studyAt} onChangeText={update('studyAt')} /> : null}
      </Row>
      {modules.sono ? <><Gap h={14} /><Row style={{ gap: 12 }}>
        <Labeled label="Dormir" value={draft.bed} onChangeText={update('bed')} /><Labeled label="Acordar" value={draft.wake} onChangeText={update('wake')} />
      </Row></> : null}
      {modules.agenda ? <><Gap h={14} /><Row style={{ gap: 12 }}>
        <Labeled label="Trabalho ou aula: início" value={draft.workStart} onChangeText={update('workStart')} placeholder="Opcional" /><Labeled label="Fim" value={draft.workEnd} onChangeText={update('workEnd')} placeholder="Opcional" />
      </Row></> : null}
      <Muted size={14} style={{ marginTop: 18 }}>Tudo isso pode mudar depois no perfil. Fichas e registros existentes são preservados.</Muted>
    </> },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Row style={{ paddingHorizontal: 10, paddingTop: 8, gap: 12 }}>
          <IconButton label="Voltar" name="chevron-back" onPress={back} />
          <View style={{ flex: 1 }}><ProgressTop value={(step + 1) / STEPS} /></View>
          <Muted size={14} num style={{ width: 44 }}>{step + 1} de {STEPS}</Muted>
        </Row>
        <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
          <Reveal key={step}>
            <Txt size={34} weight="bold" accessibilityRole="header" style={{ marginBottom: 22 }}>{pages[step].title}</Txt>
            {pages[step].body}
          </Reveal>
        </ScrollView>
        <View style={{ padding: 20, paddingTop: 12, gap: 10, borderTopWidth: 1, borderColor: colors.border }}>
          {error ? <Txt accessibilityRole="alert" size={14} color={colors.danger}>{error}</Txt> : null}
          <Button title={step < STEPS - 1 ? 'Continuar' : 'Montar meu dia'} loading={saving} onPress={next} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
