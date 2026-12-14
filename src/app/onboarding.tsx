import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { projectWeight } from '@/engines';
import type { ActivityLevel, Goal, Weekday } from '@/engines/types';
import { seedFromOnboarding } from '@/state/plan';
import type { Profile, TrainingType } from '@/state/models';
import { parseHM, fmt1 } from '@/state/time';
import { LineChart } from '@/ui/charts';
import { Button, Card, Chip, Field, Gap, Icon, IconButton, IconName, LogoP, Muted, ProgressTop, Row, Screen, Txt } from '@/ui/components';
import { MuscleMap } from '@/ui/MuscleMap';
import { colors } from '@/ui/theme';

const GOALS: [Goal, string][] = [['hipertrofia', 'Hipertrofia'], ['perda', 'Perder gordura'], ['manutencao', 'Manter o peso'], ['performance', 'Performance']];
const TYPES: [TrainingType, string, IconName][] = [['musculacao', 'Musculação', 'barbell-outline'], ['corrida', 'Corrida', 'walk-outline'], ['esportes', 'Preparo para esportes', 'football-outline']];
const LEVELS: [ActivityLevel, string][] = [['sedentario', 'Sedentário'], ['leve', 'Leve'], ['moderado', 'Moderado'], ['alto', 'Alto'], ['atleta', 'Atleta']];
const DAYS: [Weekday, string][] = [[1, 'Seg'], [2, 'Ter'], [3, 'Qua'], [4, 'Qui'], [5, 'Sex'], [6, 'Sáb'], [0, 'Dom']];
const STEPS = 6;

const Bubble = ({ text }: { text: string }) => (
  <View style={{ alignSelf: 'flex-end', backgroundColor: colors.text, borderRadius: 22, borderBottomRightRadius: 6, paddingHorizontal: 18, paddingVertical: 12, marginBottom: 8, maxWidth: '85%' }}>
    <Txt color={colors.onPrimary} size={16} num>{text}</Txt>
  </View>
);
const Ask = ({ text, hint }: { text: string; hint?: string }) => (
  <View style={{ marginTop: 18, marginBottom: 14 }}>
    <Txt size={24} weight="bold">{text}</Txt>
    {hint ? <Muted size={17} style={{ marginTop: 4 }}>{hint}</Muted> : null}
  </View>
);
const num = (s: string) => Number(s.replace(',', '.'));

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [sex, setSex] = useState<'M' | 'F'>('M');
  const [age, setAge] = useState('');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [goal, setGoal] = useState<Goal | null>(null);
  const [target, setTarget] = useState('');
  const [type, setType] = useState<TrainingType | null>(null);
  const [muscles, setMuscles] = useState<string[]>([]);
  const [days, setDays] = useState<Weekday[]>([1, 2, 5, 6]);
  const [restr, setRestr] = useState('');
  const [trainAt, setTrainAt] = useState('19:00');
  const [studyAt, setStudyAt] = useState('20:45');
  const [level, setLevel] = useState<ActivityLevel>('moderado');

  const projection = useMemo(() => {
    const w = num(weight); const t = num(target);
    if (!w || !t) return null;
    return projectWeight(w, t, t < w ? 0.5 : 0.25).map((p) => p.weightKg);
  }, [weight, target]);

  const valid = [
    name.trim().length > 0,
    num(age) >= 14 && num(age) <= 100 && num(height) >= 120 && num(height) <= 230 && num(weight) >= 35 && num(weight) <= 250,
    !!goal,
    num(target) >= 35 && num(target) <= 250 && !!type,
    days.length > 0,
    parseHM(trainAt) !== null && parseHM(studyAt) !== null,
  ][step];

  const answers: string[] = [];
  if (step > 0) answers.push(name.trim());
  if (step > 1) answers.push(`${sex === 'M' ? 'Masculino' : 'Feminino'} · ${age} anos · ${height} cm · ${weight} kg`);
  if (step > 2) answers.push(GOALS.find((g) => g[0] === goal)![1]);
  if (step > 3) answers.push(`${fmt1(num(target))} kg · ${TYPES.find((t) => t[0] === type)![1]}`);
  if (step > 4) answers.push(`${muscles.length ? muscles.join(', ') : 'Sem prioridade'} · ${days.length} dias`);

  const next = () => {
    if (step < STEPS - 1) { setStep(step + 1); return; }
    const profile: Profile = {
      id: 'me', name: name.trim(), sex, ageYears: num(age), heightCm: num(height), weightKg: num(weight), targetWeightKg: num(target),
      goal: goal!, level, trainingType: type!, priorityMuscles: muscles, trainingDays: days, restrictions: restr.trim() || 'Sem restrições',
      trainingTimeMin: parseHM(trainAt)!, studyTimeMin: parseHM(studyAt)!,
    };
    seedFromOnboarding(profile); // grava no aparelho antes do login (R1.3)
    router.push('/login');
  };

  return (
    <Screen footer={
      <Row style={{ gap: 12 }}>
        <IconButton name="chevron-back" label="Voltar" onPress={() => (step === 0 ? router.back() : setStep(step - 1))} />
        <Button title={step === STEPS - 1 ? 'Calibrar' : 'Continuar'} onPress={next} disabled={!valid} flex />
      </Row>
    }>
      <Gap h={8} />
      <ProgressTop value={(step + 1) / (STEPS + 1)} />
      <View style={{ alignItems: 'center', marginVertical: 18 }}><LogoP size={30} /></View>
      {answers.slice(-2).map((a, i) => <Bubble key={i} text={a} />)}

      {step === 0 && (<>
        <Ask text="Como você quer ser chamado?" />
        <Field value={name} onChangeText={setName} placeholder="Seu nome" autoFocus />
      </>)}

      {step === 1 && (<>
        <Ask text="Seus dados base" hint="Usados na TMB (Mifflin-St Jeor)." />
        <Row style={{ gap: 8 }}><Chip label="Masculino" active={sex === 'M'} onPress={() => setSex('M')} /><Chip label="Feminino" active={sex === 'F'} onPress={() => setSex('F')} /></Row>
        <Gap />
        <Field value={age} onChangeText={setAge} placeholder="Idade (anos)" keyboardType="numeric" />
        <Gap h={8} />
        <Field value={height} onChangeText={setHeight} placeholder="Altura (cm)" keyboardType="numeric" />
        <Gap h={8} />
        <Field value={weight} onChangeText={setWeight} placeholder="Peso atual (kg)" keyboardType="decimal-pad" />
      </>)}

      {step === 2 && (<>
        <Ask text="Qual o objetivo principal?" />
        {GOALS.map(([g, l]) => (
          <Pressable key={g} onPress={() => { setGoal(g); }} accessibilityRole="radio" accessibilityState={{ selected: goal === g }}>
            <Card style={{ marginBottom: 10, borderColor: goal === g ? colors.accent : colors.border }}>
              <Row><Txt size={17} style={{ flex: 1 }}>{l}</Txt>{goal === g ? <Icon name="checkmark-circle" color={colors.accent} /> : null}</Row>
            </Card>
          </Pressable>
        ))}
      </>)}

      {step === 3 && (<>
        <Ask text="Qual peso você quer alcançar?" />
        <Field value={target} onChangeText={setTarget} placeholder="Peso alvo (kg)" keyboardType="decimal-pad" />
        {projection ? (
          <Card style={{ marginTop: 14 }}>
            <Txt size={17} weight="semibold">Projeção estimada</Txt>
            <Muted size={13}>{projection.length - 1} semanas · simulação, não é previsão clínica</Muted>
            <LineChart values={projection} startLabel={fmt1(projection[0])} endLabel={`${fmt1(projection[projection.length - 1])} kg`} />
          </Card>
        ) : null}
        <Ask text="Qual treino você prefere?" />
        {TYPES.map(([t, l, ic]) => (
          <Pressable key={t} onPress={() => setType(t)} accessibilityRole="radio" accessibilityState={{ selected: type === t }}>
            <Card style={{ marginBottom: 10, borderColor: type === t ? colors.accent : colors.border }}>
              <Row style={{ gap: 12 }}><Icon name={ic} /><Txt size={17} style={{ flex: 1 }}>{l}</Txt><Icon name={type === t ? 'checkmark-circle' : 'chevron-forward'} color={type === t ? colors.accent : colors.textMuted} /></Row>
            </Card>
          </Pressable>
        ))}
      </>)}

      {step === 4 && (<>
        <Ask text="Quais músculos priorizar?" hint="Até 3." />
        <MuscleMap selected={muscles} onToggle={(m) => setMuscles((cur) => cur.includes(m) ? cur.filter((x) => x !== m) : cur.length >= 3 ? cur : [...cur, m])} />
                <Txt size={18} weight="semibold" style={{ marginTop: 18, marginBottom: 12 }}>Quais dias você quer treinar?</Txt>
        <Row style={{ justifyContent: 'space-between' }}>
          {DAYS.map(([d, l]) => {
            const on = days.includes(d);
            return (
              <Pressable key={d} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={l}
                onPress={() => setDays((cur) => on ? cur.filter((x) => x !== d) : [...cur, d])}
                style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: on ? colors.accent : colors.border, alignItems: 'center', justifyContent: 'center' }}>
                <Txt size={13} weight="semibold" color={on ? colors.text : colors.textDim}>{l}</Txt>
              </Pressable>
            );
          })}
        </Row>
      </>)}

      {step === 5 && (<>
        <Ask text="Alguma restrição?" hint="Lesão, alimento, horário." />
        <Row style={{ gap: 8, marginBottom: 8 }}><Chip label="Sem restrições" active={restr === ''} onPress={() => setRestr('')} /></Row>
        <Field value={restr} onChangeText={setRestr} placeholder="Ex.: dor no joelho, sem lactose" />
        <Ask text="Seus horários" />
        <Row style={{ gap: 10 }}>
          <View style={{ flex: 1 }}><Muted size={13}>Treino</Muted><Field value={trainAt} onChangeText={setTrainAt} placeholder="19:00" /></View>
          <View style={{ flex: 1 }}><Muted size={13}>Estudo</Muted><Field value={studyAt} onChangeText={setStudyAt} placeholder="20:45" /></View>
        </Row>
        <Txt size={16} weight="semibold" style={{ marginTop: 16, marginBottom: 10 }}>Nível de atividade fora do treino</Txt>
        <Row style={{ gap: 8, flexWrap: 'wrap' }}>{LEVELS.map(([l, t]) => <Chip key={l} label={t} active={level === l} onPress={() => setLevel(l)} />)}</Row>
      </>)}
    </Screen>
  );
}
