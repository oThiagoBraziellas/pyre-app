import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { bmi, macroTargets, projectWeight } from '@/engines';
import type { ActivityLevel, Goal, Weekday } from '@/engines/types';
import { getMeta, setMeta } from '@/state/db';
import type { Profile, TrainingType } from '@/state/models';
import { seedFromOnboarding } from '@/state/plan';
import { DRAFT_KEY, initialSetup, MODULES, restoreSetup, routine, validTime, type Setup } from '@/state/setup';
import { getState } from '@/state/store';
import { AVOID } from '@/state/taco';
import { fmt1, fmtInt, parseHM } from '@/state/time';
import { LineChart } from '@/ui/charts';
import { Button, Field, Gap, Icon, IconButton, Muted, ProgressTop, Row, Txt } from '@/ui/components';
import { PyreFace, PyreHero, type Mood } from '@/ui/mascot';
import { MuscleMap } from '@/ui/MuscleMap';
import { Reveal } from '@/ui/motion';
import { Ruler } from '@/ui/Ruler';
import { colors, radius } from '@/ui/theme';

const GOALS: [Goal, string][] = [['hipertrofia', 'Ganhar músculo'], ['perda', 'Perder gordura'], ['manutencao', 'Manter o peso'], ['performance', 'Render mais']];
const TYPES: [TrainingType, string][] = [['musculacao', 'Musculação'], ['corrida', 'Corrida'], ['esportes', 'Preparo para esportes']];
const PLACES: [Setup['place'], string][] = [['academia', 'Na academia'], ['casa', 'Em casa, sem aparelho']];
const EXPERIENCE: [Setup['experience'], string][] = [['iniciante', 'Estou começando ou voltando'], ['intermediario', 'Treino há mais de seis meses'], ['avancado', 'Treino pesado há anos']];
const SEX: [Setup['sex'], string][] = [['M', 'Masculino'], ['F', 'Feminino']];
const LEVELS: [ActivityLevel, string][] = [['sedentario', 'Quase parado'], ['leve', 'Ando um pouco'], ['moderado', 'Me movimento bastante'], ['alto', 'Trabalho em pé ou com esforço'], ['atleta', 'Rotina de atleta']];
const DAYS: [Weekday, string, string][] = [[1, 'Seg', 'S'], [2, 'Ter', 'T'], [3, 'Qua', 'Q'], [4, 'Qui', 'Q'], [5, 'Sex', 'S'], [6, 'Sáb', 'S'], [0, 'Dom', 'D']];

const num = (s: string) => Number(s.replace(',', '.'));
const inRange = (s: string, min: number, max: number) => /^\d+([.,]\d+)?$/.test(s.trim()) && num(s) >= min && num(s) <= max;
const labelOf = <T extends string>(items: [T, string][], v: T) => items.find(([k]) => k === v)?.[1] ?? '';

export default function Onboarding() {
  const [initial, setInitial] = useState<Setup>();
  const { module } = useLocalSearchParams<{ module?: string }>();
  const [failed, setFailed] = useState(false);
  const load = async () => {
    setFailed(false);
    try {
      const saved = await getMeta(DRAFT_KEY);
      const data = getState().data;
      const fresh = initialSetup(data.profile.me, data.settings.main);
      const draft = saved ? restoreSetup(fresh, JSON.parse(saved)) : fresh;
      // Ligar treino ou alimentação no perfil abre só o que falta responder.
      if (!saved && (module === 'treino' || module === 'dieta')) { draft.modules = { ...draft.modules, [module]: true }; draft.step = 1; }
      setInitial(draft);
    } catch { setFailed(true); }
  };
  useEffect(() => { void load(); }, []);
  if (initial) return <Chat initial={initial} />;
  return <SafeAreaView style={{ flex: 1, padding: 24, justifyContent: 'center', gap: 16 }}>
    <Txt>{failed ? 'Não foi possível recuperar seu progresso.' : 'Abrindo…'}</Txt>
    {failed && <Button title="Tentar novamente" onPress={load} />}
  </SafeAreaView>;
}

/** Uma pergunta da conversa. `pick` avança sozinha; as outras usam o botão. */
interface Step { key: string; ask: string; mood: Mood; on?: boolean; answer: string; body: React.ReactNode; error?: string; pick?: boolean; skip?: () => Partial<Setup>; extra?: React.ReactNode }

function Chat({ initial }: { initial: Setup }) {
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [happy, setHappy] = useState(false);
  const physical = draft.modules.treino || draft.modules.dieta;
  const { modules, name, sex, goal, type, muscles, days, avoid, restr } = draft;
  const set = (patch: Partial<Setup>) => { setError(''); setDraft((prev) => ({ ...prev, ...patch })); };
  useEffect(() => { void setMeta(DRAFT_KEY, JSON.stringify(draft)).catch(() => setError('Falha ao salvar o rascunho neste aparelho.')); }, [draft]);
  useEffect(() => { if (!happy) return; const t = setTimeout(() => setHappy(false), 1100); return () => clearTimeout(t); }, [happy]);

  // Números com valor sugerido na régua: o que está na tela é o que vale ao continuar.
  const age = draft.age || '25'; const height = draft.height || (sex === 'F' ? '162' : '175'); const weight = draft.weight || (sex === 'F' ? '62' : '75');
  const known = !!draft.height && !!draft.weight;
  const target = draft.target || String(Math.round(num(weight) * (goal === 'perda' ? 0.92 : goal === 'hipertrofia' ? 1.05 : 1)));
  const body = known ? bmi(num(draft.weight), num(draft.height)) : null;
  const rate = num(target) < num(weight) ? 0.5 : 0.25;
  const path = known && inRange(target, 35, 250) ? projectWeight(num(weight), num(target), rate).map((p) => p.weightKg) : [];
  const preview = routine(draft, getState().data.settings.main);

  const choice = <T extends string>(items: [T, string][], value: T, save: (v: T) => Partial<Setup>) => <View accessibilityRole="radiogroup" style={{ gap: 8 }}>{items.map(([id, label], i) => (
    <Reveal key={id} i={i}><Pressable accessibilityRole="radio" aria-checked={id === value} onPress={() => advance(save(id))}
      style={{ minHeight: 56, paddingHorizontal: 18, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface3, borderWidth: 1.5, borderColor: id === value ? colors.accent : colors.surface3 }}>
      <Txt size={16} weight="semibold" style={{ flex: 1 }}>{label}</Txt><Icon name="arrow-forward" size={18} color={id === value ? colors.accent : colors.textDim} />
    </Pressable></Reveal>))}</View>;
  const many = (items: string[], value: string[], onChange: (v: string[]) => void, label = (s: string) => s) => <Row style={{ gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>{items.map((k) => { const on = value.includes(k); return (
    <Pressable key={k} accessibilityRole="checkbox" accessibilityLabel={label(k)} aria-checked={on} onPress={() => onChange(on ? value.filter((x) => x !== k) : [...value, k])}
      style={{ minHeight: 46, paddingHorizontal: 16, borderRadius: radius.pill, flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: on ? colors.accent : colors.surface3 }}>
      {on ? <Icon name="checkmark" size={16} color={colors.onPrimary} /> : null}<Txt weight="semibold" color={on ? colors.onPrimary : colors.text}>{label(k)}</Txt></Pressable>); })}</Row>;
  const time = (key: 'trainAt' | 'studyAt' | 'bed' | 'wake' | 'workStart' | 'workEnd', label: string, placeholder?: string) => <View style={{ flex: 1 }}><Muted size={14} style={{ marginBottom: 6 }}>{label}</Muted><Field label={label} value={draft[key]} onChangeText={(v) => set({ [key]: v })} placeholder={placeholder} /></View>;

  const all: Step[] = [
    { key: 'nome', ask: 'Oi, eu sou o Pyre. Vou treinar com você. Como posso te chamar?', mood: 'feliz', answer: name.trim(), error: name.trim() ? '' : 'Me diga um nome para eu usar.',
      body: <Field label="Seu nome" value={name} onChangeText={(v) => set({ name: v })} placeholder="Seu nome" /> },
    { key: 'areas', ask: `Prazer, ${name.trim().split(' ')[0]}! O que você quer organizar comigo?`, mood: 'curioso', answer: MODULES.filter(([k]) => modules[k]).map(([, l]) => l).join(', '), error: MODULES.some(([k]) => modules[k]) ? '' : 'Escolha pelo menos uma área.',
      body: many(MODULES.map(([k]) => k), MODULES.filter(([k]) => modules[k]).map(([k]) => k), (v) => set({ modules: Object.fromEntries(MODULES.map(([k]) => [k, v.includes(k)])) as Setup['modules'] }), (k) => MODULES.find(([m]) => m === k)![1]) },
    { key: 'objetivo', on: physical, ask: 'Qual é o seu objetivo agora?', mood: 'forca', pick: true, answer: labelOf(GOALS, goal), body: choice(GOALS, goal, (v) => ({ goal: v, target: '' })) },
    { key: 'treino', on: modules.treino, ask: 'Que treino combina com você?', mood: 'curioso', pick: true, answer: labelOf(TYPES, type), body: choice(TYPES, type, (v) => ({ type: v })) },
    { key: 'experiencia', on: modules.treino, ask: 'Há quanto tempo você treina?', mood: 'escuta', pick: true, answer: labelOf(EXPERIENCE, draft.experience), body: choice(EXPERIENCE, draft.experience, (v) => ({ experience: v })) },
    { key: 'lugar', on: modules.treino && type === 'musculacao', ask: 'Onde vai ser?', mood: 'curioso', pick: true, answer: labelOf(PLACES, draft.place), body: choice(PLACES, draft.place, (v) => ({ place: v })) },
    { key: 'musculos', on: modules.treino && type === 'musculacao', ask: 'Quer dar destaque a algum músculo? Escolha até três.', mood: 'forca', answer: muscles.join(', ') || 'Todos por igual',
      body: <MuscleMap selected={muscles} onToggle={(m) => set({ muscles: muscles.includes(m) ? muscles.filter((x) => x !== m) : muscles.length < 3 ? [...muscles, m] : muscles })} /> },
    { key: 'dias', on: modules.treino, ask: 'Em quais dias a gente treina?', mood: 'feliz', answer: `${DAYS.filter(([d]) => days.includes(d)).map(([, l]) => l).join(', ')}, às ${draft.trainAt}`,
      error: !days.length ? 'Escolha pelo menos um dia.' : !validTime(draft.trainAt) ? 'Confira o horário do treino. Use o formato 19:00.' : '',
      body: <><Row style={{ justifyContent: 'space-between', marginBottom: 18 }}>{DAYS.map(([d, label, letter]) => { const on = days.includes(d); return (
        <Pressable key={d} accessibilityRole="checkbox" accessibilityLabel={label} aria-checked={on} onPress={() => set({ days: on ? days.filter((x) => x !== d) : [...days, d] })}
          style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.accent : colors.surface3 }}><Txt weight="bold" color={on ? colors.onPrimary : colors.text}>{letter}</Txt></Pressable>); })}</Row>{time('trainAt', 'Hora do treino')}</> },
    { key: 'sexo', on: physical, ask: 'Para calcular seu gasto de energia, qual sexo eu uso na fórmula?', mood: 'pensando', pick: true, answer: labelOf(SEX, sex), body: choice(SEX, sex, (v) => ({ sex: v })) },
    { key: 'idade', ask: 'Quantos anos você tem?', mood: 'curioso', answer: `${age} anos`, error: inRange(age, 18, 100) && Number.isInteger(num(age)) ? '' : 'O PYRE é para maiores de 18 anos. Informe a idade em anos completos.',
      body: <Ruler key="idade" label="Idade" unit="anos" value={age} min={18} max={100} onChange={(v) => set({ age: v })} /> },
    { key: 'altura', on: physical, ask: 'E a sua altura?', mood: 'surpreso', answer: draft.height ? `${draft.height} cm` : 'Prefiro não dizer', skip: () => ({ height: '' }), error: inRange(height, 120, 230) ? '' : 'Informe a altura em centímetros, de 120 a 230.',
      body: <Ruler key="altura" label="Altura" unit="cm" value={height} min={120} max={230} onChange={(v) => set({ height: v })} /> },
    { key: 'peso', on: physical, ask: 'Quanto você pesa hoje?', mood: 'escuta', answer: draft.weight ? `${draft.weight.replace('.', ',')} kg` : 'Prefiro não dizer', skip: () => ({ weight: '', target: '' }), error: inRange(weight, 35, 250) ? '' : 'Informe um peso de 35 a 250 kg.',
      body: <Ruler key="peso" label="Peso" unit="kg" value={weight} min={35} max={250} onChange={(v) => set({ weight: v })} /> },
    { key: 'meta', on: physical && known && goal !== 'manutencao', ask: 'Onde você quer chegar?', mood: 'forca', answer: `${target.replace('.', ',')} kg`, error: inRange(target, 35, 250) ? '' : 'Informe uma meta de 35 a 250 kg.',
      extra: body ? <View style={{ backgroundColor: colors.surface, borderRadius: radius.md, padding: 16 }}>
        <Row style={{ gap: 10 }}><Txt size={34} weight="bold" num>{fmt1(body.value)}</Txt><View style={{ flex: 1 }}><Txt weight="semibold">Índice de massa corporal</Txt><Muted size={13}>{body.range}. Não separa músculo de gordura.</Muted></View></Row>
        <View style={{ height: 12, borderRadius: 6, marginTop: 14, flexDirection: 'row', overflow: 'hidden' }}>{([[3.5, '#4AA8FF'], [6.5, '#4CD48A'], [5, colors.accentSoft], [5, colors.accent]] as const).map(([w, c]) => <View key={c} style={{ flex: w, backgroundColor: c }} />)}</View>
        <View style={{ marginLeft: `${Math.min(98, Math.max(0, ((body.value - 15) / 20) * 100))}%`, width: 4, height: 20, marginTop: -16, borderRadius: 2, backgroundColor: colors.text }} />
      </View> : null,
      body: <><Ruler key="meta" label="Meta de peso" unit="kg" value={target} min={35} max={250} onChange={(v) => set({ target: v })} />
        {path.length > 1 ? <><LineChart values={path} height={110} startLabel={fmt1(path[0])} endLabel={`${fmt1(path[path.length - 1])} kg`} /><Muted size={13} center num>Cerca de {path.length - 1} semanas em um ritmo saudável. É uma simulação.</Muted></> : null}</> },
    { key: 'movimento', on: physical, ask: 'Fora do treino, como é o seu dia?', mood: 'curioso', pick: true, answer: labelOf(LEVELS, draft.level), body: choice(LEVELS, draft.level, (v) => ({ level: v })) },
    { key: 'comida', on: modules.dieta, ask: 'Tem algo que você não come? Eu tiro do cardápio.', mood: 'pensando', answer: [...avoid, restr.trim()].filter(Boolean).join(', ') || 'Como de tudo',
      body: <>{many(AVOID.map(([k]) => k), avoid, (v) => set({ avoid: v }))}<Gap /><Field label="Outra restrição" value={restr} onChangeText={(v) => set({ restr: v })} placeholder="Outra restrição ou alergia" />{restr.trim() ? <Muted size={13} style={{ marginTop: 8 }}>O que você escreve fica anotado, mas não filtra o cardápio. Confira os ingredientes.</Muted> : null}</> },
    { key: 'sono', on: modules.sono, ask: 'A que horas você dorme e acorda?', mood: 'sono', answer: `${draft.bed} às ${draft.wake}`, error: !validTime(draft.bed) || !validTime(draft.wake) ? 'Use o formato 23:00.' : draft.bed === draft.wake ? 'Escolha horários diferentes.' : '',
      body: <Row style={{ gap: 12 }}>{time('bed', 'Dormir')}{time('wake', 'Acordar')}</Row> },
    { key: 'estudo', on: modules.estudos, ask: 'Que horas é melhor para estudar?', mood: 'escuta', answer: draft.studyAt, error: validTime(draft.studyAt) ? '' : 'Use o formato 20:45.', body: <Row>{time('studyAt', 'Hora de estudar')}</Row> },
    { key: 'trabalho', on: modules.agenda, ask: 'Tem trabalho ou aula em horário fixo? Eu não marco nada em cima.', mood: 'curioso', answer: draft.workStart && draft.workEnd ? `${draft.workStart} às ${draft.workEnd}` : 'Horário livre', skip: () => ({ workStart: '', workEnd: '' }), error: preview.error ?? '',
      body: <Row style={{ gap: 12 }}>{time('workStart', 'Começa', '09:00')}{time('workEnd', 'Termina', '18:00')}</Row> },
  ];
  const steps = all.filter((s) => s.on !== false);
  const at = Math.min(draft.step, steps.length);
  const cur = steps[at] as Step | undefined;
  const goals = macroTargets({ sex, ageYears: num(age), heightCm: num(height), weightKg: num(weight) }, draft.level, goal);

  function advance(patch: Partial<Setup> = {}) { setHappy(true); set({ ...patch, step: at + 1 }); }
  const next = () => {
    if (!cur) return void finish();
    if (cur.error) return setError(cur.error);
    // A régua mostra uma sugestão: continuar aceita o que está na tela.
    advance(cur.key === 'idade' ? { age } : cur.key === 'altura' ? { height } : cur.key === 'peso' ? { weight } : cur.key === 'meta' ? { target } : {});
  };
  const back = () => { if (saving) return; if (at) set({ step: at - 1 }); else if (router.canGoBack()) router.back(); else router.replace('/welcome'); };
  const finish = async () => {
    const missing = steps.findIndex((s) => s.error);
    if (missing >= 0) { set({ step: missing }); return setError(steps[missing].error!); }
    if (saving || !preview.settings) return;
    const previous = getState().data.profile.me;
    const kg = num(weight);
    const profile: Profile = {
      bodyKnown: false, ...previous, id: 'me', name: name.trim(), ageYears: num(age),
      // Sem treino e sem dieta nada físico é perguntado nem inventado.
      // Sem peso ou altura, as metas usam valores de referência e ficam marcadas como aproximadas.
      ...(physical ? { sex, goal, level: draft.level, heightCm: num(height), weightKg: kg, targetWeightKg: known && goal !== 'manutencao' ? num(target) : kg, bodyKnown: known } : {}),
      trainingType: type, place: draft.place, experience: draft.experience,
      priorityMuscles: type === 'musculacao' ? muscles : [], trainingDays: days.length ? days : initial.days,
      avoid, otherRestriction: restr.trim(), restrictions: [...avoid.map((a) => `sem ${a.toLowerCase()}`), restr.trim()].filter(Boolean).join(', ') || 'Sem restrições',
      trainingTimeMin: validTime(draft.trainAt) ? parseHM(draft.trainAt)! : previous?.trainingTimeMin ?? 1140,
      studyTimeMin: validTime(draft.studyAt) ? parseHM(draft.studyAt)! : previous?.studyTimeMin ?? 1245,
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

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Row style={{ paddingHorizontal: 10, paddingTop: 8, gap: 12 }}>
          <IconButton label="Voltar" name="chevron-back" onPress={back} />
          <View style={{ flex: 1 }}><ProgressTop value={at / steps.length} /></View>
          <Muted size={14} num numberOfLines={1} style={{ width: 72, textAlign: 'right', paddingRight: 8 }}>{Math.min(at + 1, steps.length)} de {steps.length}</Muted>
        </Row>
        {at === 0 ? <PyreHero mood="feliz" size={230} style={{ alignSelf: 'center' }} /> : !cur ? <PyreHero mood="feliz" size={220} style={{ alignSelf: 'center' }} />
          : <PyreFace size={92} mood={error ? 'surpreso' : happy ? 'feliz' : cur.mood} style={{ alignSelf: 'center', marginTop: 2 }} />}
        <ScrollView ref={scroll} style={{ flex: 1 }} keyboardShouldPersistTaps="handled" onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: at > 0 })} contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', padding: 20, gap: 12 }}>
          {steps.slice(0, at).map((s, i) => <View key={s.key} style={{ gap: 8 }}>
            <Muted size={15} style={{ maxWidth: '84%' }}>{s.ask}</Muted>
            <Pressable accessibilityRole="button" accessibilityLabel={`Mudar resposta: ${s.answer}`} onPress={() => set({ step: i })} style={{ alignSelf: 'flex-end', maxWidth: '84%', backgroundColor: colors.text, borderRadius: 20, borderBottomRightRadius: 6, paddingHorizontal: 16, paddingVertical: 11 }}><Txt weight="semibold" color={colors.onLight}>{s.answer}</Txt></Pressable>
          </View>)}
          <Reveal key={cur?.key ?? 'fim'}><View style={{ gap: 14 }}>
            {cur?.extra}
            <Txt size={27} weight="bold" accessibilityRole="header">{cur ? cur.ask : `Tudo certo, ${name.trim().split(' ')[0]}!`}</Txt>
            {!cur ? <View style={{ gap: 8 }}>
              <Txt size={16}>{[modules.treino && `${days.length} ${days.length === 1 ? 'treino' : 'treinos'} por semana`, modules.dieta && `~${fmtInt(goals.kcal)} kcal e ${goals.proteinG} g de proteína por dia`, modules.sono && `sono das ${draft.bed} às ${draft.wake}`].filter(Boolean).join('  ·  ')}</Txt>
              <Muted size={14}>{known || !physical ? '' : 'Sem peso e altura, uso valores de referência. '}Tudo pode mudar depois no perfil. São estimativas e não substituem um profissional.</Muted></View> : null}
          </View></Reveal>
        </ScrollView>
        <View style={{ padding: 20, paddingTop: 14, gap: 12, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, backgroundColor: colors.surface }}>
          {error ? <Txt accessibilityRole="alert" size={14} color={colors.danger}>{error}</Txt> : null}
          <View key={cur?.key ?? 'fim'}>{cur?.body}</View>
          {cur?.pick ? null : <Button title={cur ? 'Continuar' : 'Montar meu dia'} loading={saving} onPress={next} />}
          {cur?.skip ? <Button title={cur.key === 'trabalho' ? 'Não tenho' : 'Prefiro não dizer'} variant="ghost" small onPress={() => advance(cur.skip!())} /> : null}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
