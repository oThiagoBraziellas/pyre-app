import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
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
import { addDays, fmt1, fmtInt, fullDate, parseHM, todayISO } from '@/state/time';
import { Ask, Mark, Note, Paper, PaperLine, Tally, Tick } from '@/ui/Caneta';
import { LineChart } from '@/ui/charts';
import { Button, Field, Gap, IconButton, Muted, Press, Row, Txt } from '@/ui/components';
import { Figure } from '@/ui/figure';
import type { MoveKey } from '@/ui/figure/frames';
import { PyreFace } from '@/ui/mascot';
import { BeamScale, DoorHeight } from '@/ui/Medir';
import { MuscleMap } from '@/ui/MuscleMap';
import { Reveal } from '@/ui/motion';
import { Ruler } from '@/ui/Ruler';
import { colors, font, radius } from '@/ui/theme';

const GOALS: [Goal, string][] = [['hipertrofia', 'Ganhar músculo'], ['perda', 'Perder gordura'], ['manutencao', 'Manter o peso'], ['performance', 'Melhorar o desempenho']];
const TYPES: [TrainingType, string][] = [['musculacao', 'Musculação'], ['corrida', 'Corrida'], ['esportes', 'Preparo para esportes']];
const PLACES: [Setup['place'], string][] = [['academia', 'Na academia'], ['casa', 'Em casa, sem aparelho']];
const EXPERIENCE: [Setup['experience'], string][] = [['iniciante', 'Tô começando, ou voltando'], ['intermediario', 'Já faz uns meses'], ['avancado', 'Treino pesado há anos']];
const SEX: [Setup['sex'], string][] = [['M', 'Masculino'], ['F', 'Feminino']];
const LEVELS: [ActivityLevel, string][] = [['sedentario', 'Passo o dia sentado'], ['leve', 'Sento e ando um pouco'], ['moderado', 'Não paro quieto'], ['alto', 'Trabalho em pé, no esforço'], ['atleta', 'Vivo como atleta']];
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
  if (initial) return <Ficha initial={initial} />;
  return <SafeAreaView style={{ flex: 1, padding: 24, justifyContent: 'center', gap: 16 }}>
    <Txt>{failed ? 'Não foi possível recuperar seu progresso.' : 'Abrindo…'}</Txt>
    {failed && <Button title="Tentar novamente" onPress={load} />}
  </SafeAreaView>;
}

const PARTS = ['Bora se conhecer', 'O treino', 'O corpo', 'O resto do dia'];
const PART_LABEL = ['Primeira parte', 'Segunda parte', 'Terceira parte', 'Última parte'];

/** Uma pergunta da ficha. `pick` avança sozinha; as outras usam o botão. */
interface Step { key: string; part: number; eyebrow: string; ask: string; circle?: boolean; go?: string; on?: boolean; body: React.ReactNode; art?: MoveKey; error?: string; pick?: boolean; skip?: () => Partial<Setup>; skipLabel?: string }

/** Folha de rosto entre as partes. Sai sozinha ou com um toque. */
function Part({ n, onDone }: { n: number; onDone: () => void }) {
  const size = Math.min(48, useWindowDimensions().width / 7);
  const done = useRef(onDone); done.current = onDone;
  useEffect(() => { const t = setTimeout(() => done.current(), 1700); return () => clearTimeout(t); }, []);
  return <Pressable accessibilityRole="button" accessibilityLabel={`${PART_LABEL[n]}: ${PARTS[n]}. Continuar`} onPress={() => done.current()} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24 }}>
    <Reveal from="escala"><View style={{ alignItems: 'center', gap: 8 }}>
      <Muted size={15}>{PART_LABEL[n]}</Muted>
      <Mark kind={n % 2 ? 'circulo' : 'risco'} delay={300}><Txt size={size} weight="hand" center>{PARTS[n]}</Txt></Mark>
    </View></Reveal>
  </Pressable>;
}

function Ficha({ initial }: { initial: Setup }) {
  const { width } = useWindowDimensions();
  const wide = Math.min(width, 480) - 48;
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [part, setPart] = useState<number | null>(initial.step || getState().data.profile.me ? null : 0);
  // Só mostra como escolhido o que a pessoa já respondeu, não o valor padrão.
  const [seen, setSeen] = useState(getState().data.profile.me ? 99 : initial.step);
  const physical = draft.modules.treino || draft.modules.dieta;
  const { modules, name, sex, goal, type, muscles, days, avoid, restr } = draft;
  const set = (patch: Partial<Setup>) => { setError(''); setDraft((prev) => ({ ...prev, ...patch })); };
  useEffect(() => { void setMeta(DRAFT_KEY, JSON.stringify(draft)).catch(() => setError('Falha ao salvar o rascunho neste aparelho.')); }, [draft]);

  // Números com valor sugerido na régua: o que está na tela é o que vale ao continuar.
  const age = draft.age || '25'; const height = draft.height || (sex === 'F' ? '162' : '175'); const weight = draft.weight || (sex === 'F' ? '62' : '75');
  const known = !!draft.height && !!draft.weight;
  const target = draft.target || String(Math.round(num(weight) * (goal === 'perda' ? 0.92 : goal === 'hipertrofia' ? 1.05 : 1)));
  const body = known ? bmi(num(draft.weight), num(draft.height)) : null;
  const rate = num(target) < num(weight) ? 0.5 : 0.25;
  const path = known && inRange(target, 35, 250) ? projectWeight(num(weight), num(target), rate).map((p) => p.weightKg) : [];
  const preview = routine(draft, getState().data.settings.main);

  const at = draft.step;
  const first = name.trim().split(' ')[0];
  const year = days.length * 52;
  const gap = known ? Math.round((num(target) - num(weight)) * 10) / 10 : 0;
  const lean = known && inRange(target, 35, 250) && bmi(num(target), num(draft.height)).value < 18.5;
  const arrive = fullDate(addDays(todayISO(), (path.length - 1) * 7));

  const choice = <T extends string>(items: [T, string][], value: T, save: (v: T) => Partial<Setup>) => <View accessibilityRole="radiogroup" style={{ gap: 9 }}>{items.map(([id, label], i) => { const on = id === value && at < seen; return (
    <Reveal key={id} i={i}><Press accessibilityRole="radio" aria-checked={on} onPress={() => advance(save(id))}
      style={{ minHeight: 60, paddingHorizontal: 20, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', backgroundColor: on ? colors.text : colors.surface2 }}>
      <Txt size={17} weight="semibold" color={on ? colors.onLight : colors.text} style={{ flex: 1 }}>{label}</Txt>{on ? <Tick /> : null}
    </Press></Reveal>); })}</View>;
  const many = (items: string[], value: string[], onChange: (v: string[]) => void, label = (s: string) => s) => <Row style={{ gap: 9, flexWrap: 'wrap', justifyContent: 'center' }}>{items.map((k) => { const on = value.includes(k); return (
    <Pressable key={k} accessibilityRole="checkbox" accessibilityLabel={label(k)} aria-checked={on} onPress={() => onChange(on ? value.filter((x) => x !== k) : [...value, k])}
      style={{ minHeight: 48, paddingHorizontal: 18, borderRadius: radius.pill, flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: on ? colors.text : colors.surface2 }}>
      <Txt size={16} weight="semibold" color={on ? colors.onLight : colors.text}>{label(k)}</Txt>{on ? <Tick size={18} /> : null}</Pressable>); })}</Row>;
  const time = (key: 'trainAt' | 'studyAt' | 'bed' | 'wake' | 'workStart' | 'workEnd', label: string, placeholder?: string) => <View style={{ flex: 1 }}><Muted size={14} center style={{ marginBottom: 6 }}>{label}</Muted>
    <TextInput accessibilityLabel={label} value={draft[key]} onChangeText={(v) => set({ [key]: v })} placeholder={placeholder} placeholderTextColor={colors.textDim} selectTextOnFocus
      style={{ minHeight: 76, borderRadius: radius.md, backgroundColor: colors.surface2, color: colors.text, fontFamily: font.bold, fontSize: 34, textAlign: 'center', width: '100%' }} /></View>;

  const all: Step[] = [
    { key: 'nome', part: 0, eyebrow: 'Toda academia começa por ela', ask: 'Abre a sua *ficha*', go: 'Esse é meu nome', error: name.trim() ? '' : 'Escreve um nome para eu usar.',
      body: <><Paper holes style={{ paddingBottom: 30 }}>
        <Txt size={13} weight="bold" color={colors.onLight} style={{ letterSpacing: 1 }}>FICHA DE TREINO</Txt><Gap h={18} />
        <PaperLine label="Nome"><TextInput testID="linha" accessibilityLabel="Seu nome" value={name} onChangeText={(v) => set({ name: v })} placeholder="escreve aqui" placeholderTextColor={colors.paperLine} autoCapitalize="words" autoComplete="given-name" maxLength={60} onSubmitEditing={() => next()} returnKeyType="next"
          style={{ flex: 1, minWidth: 0, minHeight: 50, padding: 0, fontFamily: font.hand, fontSize: 36, color: colors.accent, caretColor: colors.accent } as object} /></PaperLine>
        <Gap h={10} /><PaperLine label="Objetivo">{' '}</PaperLine><Gap h={10} /><PaperLine label="Dias">{' '}</PaperLine>
      </Paper><Note arrow="cima" style={{ marginTop: 14 }}>o resto a gente preenche junto</Note></> },
    { key: 'areas', part: 0, eyebrow: `Prazer, ${first}`, ask: 'O que entra na sua *ficha?*', go: 'É isso', error: MODULES.some(([k]) => modules[k]) ? '' : 'Escolhe pelo menos uma área.',
      body: <>{many(MODULES.map(([k]) => k), MODULES.filter(([k]) => modules[k]).map(([k]) => k), (v) => set({ modules: Object.fromEntries(MODULES.map(([k]) => [k, v.includes(k)])) as Setup['modules'] }), (k) => MODULES.find(([m]) => m === k)![1])}<Note style={{ marginTop: 24 }} color={colors.textMuted}>tira o que não for usar</Note></> },
    { key: 'objetivo', part: 0, on: physical, eyebrow: 'Sem enrolar', ask: 'Qual é o seu *objetivo?*', pick: true, body: choice(GOALS, goal, (v) => ({ goal: v, target: '' })) },
    { key: 'treino', part: 1, on: modules.treino, eyebrow: 'Pode ser sincero', ask: 'Que treino você *curte?*', art: 'corrida', pick: true, body: choice(TYPES, type, (v) => ({ type: v })) },
    { key: 'experiencia', part: 1, on: modules.treino, eyebrow: 'Pra acertar a carga', ask: 'Há quanto tempo você *treina?*', art: 'supino', pick: true, body: choice(EXPERIENCE, draft.experience, (v) => ({ experience: v })) },
    { key: 'lugar', part: 1, on: modules.treino && type === 'musculacao', eyebrow: 'E o lugar?', ask: 'Onde vai *ser?*', art: draft.place === 'casa' && at < seen ? 'flexao' : 'agachamento', pick: true, body: choice(PLACES, draft.place, (v) => ({ place: v })) },
    { key: 'musculos', part: 1, on: modules.treino && type === 'musculacao', eyebrow: 'Escolhe até três', ask: 'Qual parte pede *reforço?*', go: muscles.length ? 'Fechou' : 'O corpo todo por igual',
      body: <MuscleMap selected={muscles} onToggle={(m) => set({ muscles: muscles.includes(m) ? muscles.filter((x) => x !== m) : muscles.length < 3 ? [...muscles, m] : muscles })} /> },
    { key: 'dias', part: 1, on: modules.treino, eyebrow: 'Marca com um X', ask: 'Quais dias você *treina?*', go: 'Combinado',
      error: !days.length ? 'Escolhe pelo menos um dia.' : !validTime(draft.trainAt) ? 'Confere o horário do treino. O formato é 19:00.' : '',
      body: <><Paper holes tilt={-1} style={{ paddingHorizontal: 10 }}>
        <Txt size={26} weight="hand" color={colors.accent} style={{ paddingHorizontal: 6 }}>{first ? `Semana de ${first}` : 'Minha semana'}</Txt><Gap h={8} />
        <Row style={{ borderWidth: 1.5, borderColor: colors.onLight }}>{DAYS.map(([d, label], i) => { const on = days.includes(d); return (
          <Pressable key={d} accessibilityRole="checkbox" accessibilityLabel={label} aria-checked={on} onPress={() => set({ days: on ? days.filter((x) => x !== d) : [...days, d] })}
            style={{ flex: 1, height: 78, alignItems: 'center', borderLeftWidth: i ? 1 : 0, borderColor: colors.onLight }}>
            <Txt size={12} weight="bold" color={colors.onLight} style={{ paddingVertical: 5 }}>{label}</Txt><View style={{ height: 40, justifyContent: 'center' }}>{on ? <Tick kind="x" size={34} /> : null}</View></Pressable>); })}</Row>
      </Paper><Gap h={26} /><Row style={{ width: 170, alignSelf: 'center' }}>{time('trainAt', 'A que horas?')}</Row></> },
    { key: 'ano', part: 1, on: modules.treino && days.length > 0, eyebrow: `Indo ${days.length === 1 ? 'uma vez' : `${days.length} vezes`} por semana`, ask: `Em um ano são *${year} treinos*`, circle: true, go: 'Bora riscar',
      body: <><Tally n={year} first={days.length} width={wide} size={year > 260 ? 18 : 22} delay={500} /><Note arrow="cima" delay={2200} style={{ marginTop: 10 }}>cada risco é um treino. os azuis são desta primeira semana</Note></> },
    { key: 'sexo', part: 2, on: physical, eyebrow: 'Só pra conta de energia', ask: 'Qual sexo entra na *fórmula?*', pick: true, body: choice(SEX, sex, (v) => ({ sex: v })) },
    { key: 'idade', part: 2, eyebrow: 'Sem mentir', ask: 'Quantos anos você *tem?*', go: 'É isso mesmo', error: inRange(age, 18, 100) && Number.isInteger(num(age)) ? '' : 'O PYRE é para maiores de 18 anos. Informe a idade em anos completos.',
      body: <Ruler key="idade" label="Idade" unit="anos" value={age} min={18} max={100} onChange={(v) => set({ age: v })} /> },
    { key: 'altura', part: 2, on: physical, eyebrow: 'Encosta no batente', ask: 'Quanto você *mede?*', go: 'Pode marcar', skip: () => ({ height: '' }), error: inRange(height, 120, 230) ? '' : 'Informe a altura em centímetros, de 120 a 230.',
      body: <DoorHeight value={height} min={120} max={230} onChange={(v) => set({ height: v })} /> },
    { key: 'peso', part: 2, on: physical, eyebrow: 'É só um número', ask: 'Quanto você *pesa* hoje?', go: 'Esse é meu peso', skip: () => ({ weight: '', target: '' }), error: inRange(weight, 35, 250) ? '' : 'Informe um peso de 35 a 250 kg.',
      body: <BeamScale key="peso" label="Peso" value={weight} min={35} max={250} onChange={(v) => set({ weight: v })} /> },
    { key: 'meta', part: 2, on: physical && known && goal !== 'manutencao', eyebrow: body ? `Seu IMC hoje: ${fmt1(body.value)}. ${body.range}.` : '', ask: 'Onde você quer *chegar?*', go: 'Quero chegar lá', error: inRange(target, 35, 250) ? '' : 'Informe uma meta de 35 a 250 kg.',
      body: <><BeamScale key="meta" label="Meta de peso" value={target} min={35} max={250} onChange={(v) => set({ target: v })} note={lean ? undefined : !gap ? 'ficar onde está também vale' : `${fmt1(Math.abs(gap)).replace(',0', '')} kg a ${gap > 0 ? 'mais' : 'menos'}`} />
        {lean ? <Muted size={14} center style={{ marginTop: 10 }}>Esse peso fica abaixo da faixa de referência para a sua altura. Converse com um médico ou nutricionista antes.</Muted> : null}</> },
    { key: 'caminho', part: 2, on: physical && known && goal !== 'manutencao' && path.length > 1, eyebrow: 'Em um ritmo saudável', ask: `Você chega lá perto de *${arrive}*`, go: 'Quero esse caminho',
      body: <><LineChart values={path} height={190} endLabel={`${fmt1(path[path.length - 1] ?? 0)} kg`} /><Row style={{ justifyContent: 'space-between', paddingRight: 14 }}><Muted size={13}>hoje, {fmt1(path[0] ?? 0)} kg</Muted><Muted size={13}>{arrive}</Muted></Row><Note style={{ marginTop: 6 }}>{`${fmt1(Math.abs(gap)).replace(',0', '')} kg em ${path.length - 1} ${path.length === 2 ? 'semana' : 'semanas'}`}</Note><Muted size={13} center style={{ marginTop: 14 }}>É uma simulação. O corpo de cada um responde de um jeito.</Muted></> },
    { key: 'movimento', part: 2, on: physical, eyebrow: 'Fora do treino', ask: 'Como é o seu *dia?*', pick: true, body: choice(LEVELS, draft.level, (v) => ({ level: v })) },
    { key: 'comida', part: 3, on: modules.dieta, eyebrow: 'Eu tiro do cardápio', ask: 'O que você *não come?*', go: avoid.length || restr.trim() ? 'Pode tirar' : 'Como de tudo',
      body: <>{many(AVOID.map(([k]) => k), avoid, (v) => set({ avoid: v }))}<Gap h={18} /><Field label="Outra restrição" value={restr} onChangeText={(v) => set({ restr: v })} placeholder="Outra restrição ou alergia" />{restr.trim() ? <Muted size={13} center style={{ marginTop: 8 }}>O que você escreve fica anotado, mas não filtra o cardápio. Confira os ingredientes.</Muted> : null}</> },
    { key: 'sono', part: 3, on: modules.sono, eyebrow: 'Músculo cresce dormindo', ask: 'Que horas você *dorme* e acorda?', go: 'É por aí', error: !validTime(draft.bed) || !validTime(draft.wake) ? 'Use o formato 23:00.' : draft.bed === draft.wake ? 'Escolhe horários diferentes.' : '',
      body: <><Row style={{ gap: 12 }}>{time('bed', 'Dormir')}{time('wake', 'Acordar')}</Row>{preview.settings ? <Note delay={0} style={{ marginTop: 18 }}>{`${fmt1(preview.settings.sleepGoalMin / 60).replace(',0', '')} horas de sono`}</Note> : null}</> },
    { key: 'estudo', part: 3, on: modules.estudos, eyebrow: 'Quando a cabeça rende', ask: 'Que horas você *estuda?*', go: 'Anota aí', error: validTime(draft.studyAt) ? '' : 'Use o formato 20:45.', body: <Row style={{ width: 170, alignSelf: 'center' }}>{time('studyAt', 'Começo')}</Row> },
    { key: 'trabalho', part: 3, on: modules.agenda, eyebrow: 'Não marco nada em cima', ask: 'Tem trabalho ou aula em *horário fixo?*', go: 'Tenho, é esse', skip: () => ({ workStart: '', workEnd: '' }), skipLabel: 'Não tenho', error: preview.error ?? (draft.workStart ? '' : 'Preenche os dois horários ou toca em Não tenho.'),
      body: <Row style={{ gap: 12 }}>{time('workStart', 'Começa', '09:00')}{time('workEnd', 'Termina', '18:00')}</Row> },
  ];
  const steps = all.filter((s) => s.on !== false);
  const cur = steps[at] as Step | undefined; // passou da última: a ficha pronta
  const goals = macroTargets({ sex, ageYears: num(age), heightCm: num(height), weightKg: num(weight) }, draft.level, goal);

  function advance(patch: Partial<Setup> = {}) {
    const now = cur?.part ?? 0;
    set({ ...patch, step: at + 1 });
    setSeen((n) => Math.max(n, at + 1));
    const to = steps[at + 1]?.part;
    if (to !== undefined && to > now) setPart(to);
  }
  const next = () => {
    if (!cur) return void finish();
    if (cur.error) return setError(cur.error);
    // A régua mostra uma sugestão: continuar aceita o que está na tela.
    advance(cur.key === 'idade' ? { age } : cur.key === 'altura' ? { height } : cur.key === 'peso' ? { weight } : cur.key === 'meta' ? { target } : {});
  };
  const back = () => { if (saving) return; if (at) set({ step: Math.min(at, steps.length) - 1 }); else if (router.canGoBack()) router.back(); else router.replace('/welcome'); };
  const finish = async () => {
    // Trabalho em branco é resposta válida: a pessoa tocou em Não tenho.
    const missing = steps.findIndex((s) => s.key === 'trabalho' ? preview.error : s.error);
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

  const frame = { flex: 1, backgroundColor: colors.bg, width: '100%', maxWidth: 480, alignSelf: 'center' } as const;
  if (part !== null) return <SafeAreaView style={frame}><Part key={part} n={part} onDone={() => setPart(null)} /></SafeAreaView>;
  const lines = ([
    ['Nome', name.trim()], physical && ['Objetivo', labelOf(GOALS, goal).toLowerCase()], modules.treino && ['Treino', labelOf(TYPES, type).toLowerCase()],
    modules.treino && ['Dias', `${DAYS.filter(([d]) => days.includes(d)).map(([, l]) => l.toLowerCase()).join(', ')}, às ${draft.trainAt}`],
    modules.dieta && ['Comida', `${fmtInt(goals.kcal)} kcal, ${goals.proteinG} g de proteína`], modules.sono && ['Sono', `das ${draft.bed} às ${draft.wake}`], modules.estudos && ['Estudo', `às ${draft.studyAt}`],
  ] as (false | [string, string])[]).filter((x) => !!x);
  return (
    <SafeAreaView style={frame}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Row style={{ paddingLeft: 10, paddingRight: 54, paddingTop: 8, gap: 8 }}>
          <IconButton label="Voltar" name="chevron-back" onPress={back} />
          <View accessible accessibilityRole="progressbar" accessibilityLabel={`Pergunta ${Math.min(at + 1, steps.length)} de ${steps.length}`} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: colors.surface3 }}><View style={{ height: 3, borderRadius: 2, width: `${Math.min(1, at / steps.length) * 100}%`, backgroundColor: colors.text }} /></View>
        </Row>
        <ScrollView key={cur?.key ?? 'fim'} style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 18, gap: 28 }}>
          <Reveal><View style={{ gap: 6 }}>
            <Muted size={15} weight="semibold" center>{cur ? cur.eyebrow : 'Tudo anotado'}</Muted>
            <Ask kind={cur?.circle ? 'circulo' : 'risco'}>{cur ? cur.ask : `Tá pronta, *${first}*`}</Ask>
          </View></Reveal>
          {cur?.art ? <Figure move={cur.art} size={150} speed={0.7} style={{ alignSelf: 'center', marginVertical: -8 }} /> : null}
          <View>{cur ? cur.body : <Reveal from="escala"><Paper holes tilt={-1.6} style={{ paddingBottom: 24 }}>
            <Txt size={13} weight="bold" color={colors.onLight} style={{ letterSpacing: 1, marginBottom: 6 }}>FICHA DE TREINO</Txt>
            {lines.map(([l, v]) => <PaperLine key={l} label={l}>{v}</PaperLine>)}
            <View style={{ position: 'absolute', right: 10, top: -22, transform: [{ rotate: '9deg' }] }}><PyreFace mood="feliz" size={84} /></View>
          </Paper></Reveal>}</View>
          {!cur ? <Muted size={13} center>{known || !physical ? '' : 'Sem peso e altura, uso valores de referência. '}Dá pra mudar tudo depois no perfil. São estimativas e não substituem um profissional.</Muted> : null}
        </ScrollView>
        <View style={{ paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16, gap: 4 }}>
          {error ? <Txt accessibilityRole="alert" size={14} center color={colors.danger} style={{ marginBottom: 8 }}>{error}</Txt> : null}
          {cur?.pick ? null : <Button testID="seguir" title={cur ? cur.go ?? 'Continuar' : 'Começar'} variant="light" loading={saving} onPress={next} />}
          {cur?.skip ? <Button title={cur.skipLabel ?? 'Prefiro não dizer'} variant="outline" small style={{ alignSelf: 'center' }} plain onPress={() => advance(cur.skip!())} /> : null}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
