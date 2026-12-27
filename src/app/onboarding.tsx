import React, { useContext, useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, KeyboardAvoidingView, Platform, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { bmi, macroTargets, projectWeight } from '@/engines';
import type { ActivityLevel, Goal, Weekday } from '@/engines/types';
import { getMeta, setMeta } from '@/state/db';
import type { Profile, TrainingType } from '@/state/models';
import { seedFromOnboarding } from '@/state/plan';
import { KINDS, savePrefs } from '@/state/prefs';
import { DRAFT_KEY, initialSetup, MODULES, restoreSetup, routine, stepsFor, stepsOf, type AreaSetup, type Setup, type StepKey } from '@/state/setup';
import { getState, useStore } from '@/state/store';
import { AVOID } from '@/state/taco';
import { addDays, fmt1, fmtInt, fullDate, parseHM, todayISO } from '@/state/time';
import { Carteira, figureFor } from '@/ui/Carteira';
import { LineChart } from '@/ui/charts';
import { Button, Field, Gap, Icon, IconButton, Muted, Press, Row, Txt, useTapFeedback } from '@/ui/components';
import { Figure, type ArtKey } from '@/ui/figure';
import { Hora } from '@/ui/Hora';
import { goBack as leaveTo } from '@/ui/nav';
import { Ask, Note, Tick } from '@/ui/Marca';
import { PyreFace, type Mood } from '@/ui/mascot';
import { MuscleMap } from '@/ui/MuscleMap';
import { Reduced, Reveal } from '@/ui/motion';
import { Palco } from '@/ui/Palco';
import { Ruler } from '@/ui/Ruler';
import { colors, radius } from '@/ui/theme';

const GOALS: [Goal, string, ArtKey][] = [['hipertrofia', 'Ganhar músculo', 'rosca-direta'], ['perda', 'Perder gordura', 'corda'], ['manutencao', 'Manter o peso', 'prancha'], ['performance', 'Melhorar o desempenho', 'salto-caixa']];
const TYPES: [TrainingType, string, ArtKey][] = [['musculacao', 'Musculação', 'supino'], ['corrida', 'Corrida', 'corrida'], ['esportes', 'Preparo para esportes', 'burpee']];
const PLACES: [Setup['place'], string, ArtKey][] = [['academia', 'Na academia', 'leg-press'], ['casa', 'Em casa, sem aparelho', 'flexao']];
const EXPERIENCE: [Setup['experience'], string, ArtKey][] = [['iniciante', 'Estou começando ou voltando', 'agachamento-livre-peso'], ['intermediario', 'Já faz uns meses', 'agachamento-goblet'], ['avancado', 'Treino pesado há anos', 'agachamento']];
const SEX: [Setup['sex'], string, ArtKey][] = [['M', 'Masculino', 'cardio'], ['F', 'Feminino', 'cardio']];
const LEVELS: [ActivityLevel, string, ArtKey][] = [['sedentario', 'Passo o dia sentado', 'trabalhar'], ['leve', 'Sento e ando um pouco', 'esperar'], ['moderado', 'Não paro quieto', 'caminhada'], ['alto', 'Trabalho em pé, no esforço', 'encolhimento'], ['atleta', 'Vivo como atleta', 'corrida']];
const DAYS: [Weekday, string][] = [[1, 'Seg'], [2, 'Ter'], [3, 'Qua'], [4, 'Qui'], [5, 'Sex'], [6, 'Sáb'], [0, 'Dom']];

const num = (s: string) => Number(s.replace(',', '.'));
const inRange = (s: string, min: number, max: number) => /^\d+([.,]\d+)?$/.test(s.trim()) && num(s) >= min && num(s) <= max;
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default function Onboarding() {
  const [initial, setInitial] = useState<Setup>();
  const { module } = useLocalSearchParams<{ module?: string }>();
  // Quem já configurou edita ponto a ponto em Configurações. Aqui só entra para ligar uma área que falta dado.
  const [done] = useState(() => getState().onboarded);
  const area: AreaSetup | null = done && (module === 'treino' || module === 'dieta') ? module : null;
  const [failed, setFailed] = useState(false);
  const load = async () => {
    setFailed(false);
    try {
      const saved = area ? null : await getMeta(DRAFT_KEY);
      const { data, auth } = getState();
      const fresh = initialSetup(data.profile.me, data.settings.main, auth?.name);
      const draft = saved ? restoreSetup(fresh, JSON.parse(saved)) : fresh;
      if (area) draft.modules = { ...draft.modules, [area]: true };
      setInitial(draft);
    } catch { setFailed(true); }
  };
  useEffect(() => { void load(); }, []);
  if (done && !area) return <Redirect href="/configuracoes" />;
  if (initial) return <Perguntas initial={initial} area={area} />;
  return <SafeAreaView style={{ flex: 1, padding: 24, justifyContent: 'center', gap: 16 }}>
    <Txt>{failed ? 'Não foi possível recuperar seu progresso.' : 'Abrindo…'}</Txt>
    {failed && <Button title="Tentar novamente" onPress={load} />}
  </SafeAreaView>;
}

/** Uma pergunta. `pick` avança sozinha depois de mostrar a escolha; as outras usam o botão. */
interface Step { say: string; ask: string; art: ArtKey; mood?: Mood; go?: string; body: React.ReactNode; error?: string; pick?: boolean; skip?: () => Partial<Setup> }

function Perguntas({ initial, area }: { initial: Setup; area: AreaSetup | null }) {
  const { width, height: tall } = useWindowDimensions();
  const reduced = useContext(Reduced);
  const tap = useTapFeedback();
  const editing = !!area;
  const [known0] = useState(() => { const p = getState().data.profile.me; return { goal: !!p?.goal, sex: !!p?.sex }; });
  const steps0 = (d: Setup) => area ? stepsFor(area, d, initial, known0) : stepsOf(d, initial, false);
  const wide = Math.min(width, 480) - 44;
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [dir, setDir] = useState<1 | -1>(1);
  // Um toque por pergunta: o segundo toque de um toque duplo não pode responder a próxima.
  const locked = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const order = steps0(draft);
  const at: StepKey = order.includes(draft.at as StepKey) ? draft.at as StepKey : order[0];
  const index = order.indexOf(at);
  const bars = order.filter((k) => k !== 'fim');
  const physical = draft.modules.treino || draft.modules.dieta;
  const { modules, name, sex, goal, type, muscles, days, avoid, restr } = draft;
  const set = (patch: Partial<Setup>) => { setError(''); setDraft((prev) => ({ ...prev, ...patch })); };
  // Ligar uma área não deixa rascunho: cancelar no meio não grava nada.
  useEffect(() => { if (!area) void setMeta(DRAFT_KEY, JSON.stringify(draft)).catch(() => setError('Falha ao salvar o rascunho neste aparelho.')); }, [draft, area]);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { scroll.current?.scrollTo({ y: 0, animated: false }); const t = setTimeout(() => { locked.current = false; }, 260); return () => clearTimeout(t); }, [at]);

  // Números com valor sugerido na régua: o que está na tela é o que vale ao continuar.
  const age = draft.age || '25'; const height = draft.height || (sex === 'F' ? '162' : '175'); const weight = draft.weight || (sex === 'F' ? '62' : '75');
  const known = !!draft.height && !!draft.weight;
  const target = draft.target || String(Math.round(num(weight) * (goal === 'perda' ? 0.92 : goal === 'hipertrofia' ? 1.05 : 1)));
  const body = known ? bmi(num(draft.weight), num(draft.height), num(age)) : null;
  const path = known && inRange(target, 35, 250) ? projectWeight(num(weight), num(target)).map((p) => p.weightKg) : [];
  const preview = routine(draft, getState().data.settings.main);
  const first = name.trim().split(' ')[0];
  const gap = known ? Math.round((num(target) - num(weight)) * 10) / 10 : 0;
  const lean = known && inRange(target, 35, 250) && bmi(num(target), num(draft.height), num(age)).low;
  const arrive = fullDate(addDays(todayISO(), (path.length - 1) * 7));
  const answered = draft.seen.includes(at);
  const artOf = <T extends string>(items: [T, string, ArtKey][], v: T) => items.find(([k]) => k === v)?.[2] ?? 'vencer';

  /** Guarda a resposta e vai para a próxima pergunta que existe depois dela. */
  const advance = (patch: Partial<Setup> = {}, wait = 0) => {
    if (locked.current) return;
    locked.current = true;
    const next = { ...draft, ...patch, seen: [...new Set([...draft.seen, at])] };
    const list = steps0(next);
    const to = list[list.indexOf(at) + 1];
    if (!to) { setDraft(next); timer.current = setTimeout(() => { locked.current = false; void finish(next); }, reduced ? 0 : wait); return; }
    setError(''); setDir(1); setDraft(next);
    timer.current = setTimeout(() => setDraft((d) => ({ ...d, at: to })), reduced ? 0 : wait);
  };
  const back = () => {
    if (saving || locked.current) return;
    if (index > 0) { locked.current = true; setError(''); setDir(-1); setDraft((d) => ({ ...d, at: order[index - 1] })); }
    else if (editing) leaveTo('/configuracoes/areas');
  };
  const goBack = useRef(back); goBack.current = back;
  useEffect(() => { // botão voltar do Android anda uma pergunta, não fecha tudo
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { goBack.current(); return true; });
    return () => sub.remove();
  }, []);

  const choice = <T extends string>(items: [T, string, ArtKey][], value: T, save: (v: T) => Partial<Setup>) => <View accessibilityRole="radiogroup" style={{ gap: 9 }}>{items.map(([id, label, art], i) => { const on = id === value && answered; return (
    <Reveal key={id} i={i} from="direita"><Press accessibilityRole="radio" aria-checked={on} onPress={() => { tap(); advance(save(id), 420); }}
      style={{ minHeight: items.length > 4 ? 70 : 82, paddingLeft: 18, paddingRight: 8, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: on ? colors.accent : colors.surface2 }}>
      <Txt size={18} weight="semibold" style={{ flex: 1 }}>{label}</Txt>{on ? <Tick color={colors.onPrimary} /> : null}
      {art === 'cardio' ? null : <Figure speed={on ? 1.8 : 0} move={art} size={items.length > 4 ? 60 : 72} />}
    </Press></Reveal>); })}</View>;
  const many = (items: string[], value: string[], onChange: (v: string[]) => void, label = (s: string) => s) => <Row style={{ gap: 9, flexWrap: 'wrap' }}>{items.map((k, i) => { const on = value.includes(k); return (
    <Reveal key={k} i={i} from="escala"><Press accessibilityRole="checkbox" accessibilityLabel={label(k)} aria-checked={on} onPress={() => { tap(); onChange(on ? value.filter((x) => x !== k) : [...value, k]); }}
      style={{ minHeight: 50, paddingHorizontal: 16, borderRadius: radius.md, flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: on ? colors.accent : colors.surface2 }}>
      <Icon name={on ? 'checkmark' : 'add'} size={18} color={on ? colors.onPrimary : colors.textMuted} /><Txt size={16} weight="semibold">{label(k)}</Txt></Press></Reveal>); })}</Row>;

  const steps: Record<Exclude<StepKey, 'fim'>, Step> = {
    nome: { say: 'Oi! Eu sou o Pyre.', ask: 'Como eu te *chamo?*', art: 'entrar', error: name.trim() ? '' : 'Escreva seu nome.',
      body: <Field label="Seu nome" value={name} onChangeText={(v) => set({ name: v.slice(0, 60) })} placeholder="Seu nome" words autoFocus onSubmit={() => next()} /> },
    areas: { say: `Prazer, ${first}!`, ask: 'O que entra no seu *plano?*', art: 'vencer', mood: 'feliz', error: MODULES.some(([k]) => modules[k]) ? '' : 'Escolha pelo menos uma área.',
      body: <>{many(MODULES.map(([k]) => k), MODULES.filter(([k]) => modules[k]).map(([k]) => k), (v) => set({ modules: Object.fromEntries(MODULES.map(([k]) => [k, v.includes(k)])) as Setup['modules'] }), (k) => MODULES.find(([m]) => m === k)![1])}<Note style={{ marginTop: 22 }}>Tire o que não for usar. Dá para ligar depois, em Configurações.</Note></> },
    objetivo: { say: 'Muda o plano e as metas.', ask: 'Qual é o seu *objetivo?*', art: answered ? artOf(GOALS, goal) : 'terra', pick: true, body: choice(GOALS, goal, (v) => ({ goal: v, target: '' })) },
    treino: { say: 'Define suas fichas.', ask: 'Que treino você *faz?*', art: answered ? artOf(TYPES, type) : 'corda', pick: true, body: choice(TYPES, type, (v) => ({ type: v })) },
    experiencia: { say: 'Ajusta a carga inicial.', ask: 'Há quanto tempo você *treina?*', art: answered ? artOf(EXPERIENCE, draft.experience) : 'swing', mood: 'curioso', pick: true, body: choice(EXPERIENCE, draft.experience, (v) => ({ experience: v })) },
    lugar: { say: 'Define os exercícios.', ask: 'Onde vai *ser?*', art: answered ? artOf(PLACES, draft.place) : 'puxada-alta', pick: true, body: choice(PLACES, draft.place, (v) => ({ place: v })) },
    musculos: { say: 'Escolha até três.', ask: 'Qual parte pede *reforço?*', art: figureFor({ trainingType: type, place: draft.place, priorityMuscles: muscles.slice(-1) }), mood: 'forca', go: muscles.length ? 'Continuar' : 'O corpo todo por igual',
      body: <MuscleMap selected={muscles} onToggle={(m) => set({ muscles: muscles.includes(m) ? muscles.filter((x) => x !== m) : muscles.length < 3 ? [...muscles, m] : muscles })} /> },
    dias: { say: 'Entram no seu plano.', ask: 'Quais dias você *treina?*', art: 'agenda', go: 'Continuar', error: days.length ? '' : 'Escolha pelo menos um dia.',
      body: <><Row style={{ gap: 6 }}>{DAYS.map(([d, label], i) => { const on = days.includes(d); return (
        <Reveal key={d} i={i} style={{ flex: 1 }}><Press accessibilityRole="checkbox" accessibilityLabel={label} aria-checked={on} onPress={() => { tap(); set({ days: on ? days.filter((x) => x !== d) : [...days, d] }); }}
          style={{ height: 84, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: on ? colors.accent : colors.surface2 }}>
          <Txt size={14} weight="bold">{label}</Txt><Icon name={on ? 'barbell' : 'ellipse-outline'} size={18} color={on ? colors.onPrimary : colors.textDim} /></Press></Reveal>); })}</Row>
        <Gap /><Hora label="Começo às" value={draft.trainAt} onChange={(v) => set({ trainAt: v })} /></> },
    sexo: { say: 'Usado só na estimativa de energia.', ask: 'Qual sexo entra na *fórmula?*', art: 'cardio', mood: 'pensando', pick: true, body: choice(SEX, sex, (v) => ({ sex: v })) },
    idade: { say: 'Usada na estimativa de energia.', ask: 'Quantos anos você *tem?*', art: 'folga', error: inRange(age, 18, 100) && Number.isInteger(num(age)) ? '' : 'O PYRE é para maiores de 18 anos. Informe a idade em anos completos.',
      body: <Ruler key="idade" label="Idade" unit="anos" value={age} min={18} max={100} onChange={(v) => set({ age: v })} /> },
    altura: { say: 'Usada na estimativa de energia.', ask: 'Quanto você *mede?*', art: 'cadeirinha', skip: () => ({ height: '' }), error: inRange(height, 120, 230) ? '' : 'Informe a altura em centímetros, de 120 a 230.',
      body: <Ruler key="altura" label="Altura" unit="cm" value={height} min={120} max={230} onChange={(v) => set({ height: v })} /> },
    peso: { say: 'Ajusta metas e carga inicial.', ask: 'Quanto você *pesa* hoje?', art: 'balanca', skip: () => ({ weight: '', target: '' }), error: inRange(weight, 35, 250) ? '' : 'Informe um peso de 35 a 250 kg.',
      body: <Ruler key="peso" label="Peso" unit="kg" value={weight} min={35} max={250} onChange={(v) => set({ weight: v })} /> },
    meta: { say: body ? `Seu IMC hoje: ${fmt1(body.value)}. ${body.range}.` : '', ask: 'Onde você quer *chegar?*', art: 'escalador', error: inRange(target, 35, 250) ? '' : 'Informe uma meta de 35 a 250 kg.',
      body: <><Ruler key="meta" label="Meta de peso" unit="kg" value={target} min={35} max={250} onChange={(v) => set({ target: v })} />
        <Note style={{ marginTop: 20 }}>{lean ? 'Esse peso fica abaixo da faixa de referência para a sua altura. Converse com um médico ou nutricionista antes.' : !gap ? 'Ficar onde está também vale.' : `São ${fmt1(Math.abs(gap)).replace(',0', '')} kg a ${gap > 0 ? 'mais' : 'menos'}.`}</Note></> },
    caminho: { say: 'Uma simulação.', ask: `Você chega perto de *${arrive}*`, art: 'subida-banco', mood: 'feliz', go: 'Continuar',
      body: <><LineChart values={path} height={180} endLabel={`${fmt1(path[path.length - 1] ?? 0)} kg`} /><Row style={{ justifyContent: 'space-between', paddingRight: 14 }}><Muted size={13}>hoje, {fmt1(path[0] ?? 0)} kg</Muted><Muted size={13}>{arrive}</Muted></Row>
        <Note style={{ marginTop: 16 }}>{`São ${fmt1(Math.abs(gap)).replace(',0', '')} kg em ${plural(path.length - 1, 'semana', 'semanas')}. É uma simulação: cada corpo responde de um jeito.`}</Note></> },
    movimento: { say: 'Conta na estimativa de energia.', ask: 'Como é o seu *dia?*', art: answered ? artOf(LEVELS, draft.level) : 'caminhada', pick: true, body: choice(LEVELS, draft.level, (v) => ({ level: v })) },
    comida: { say: 'Sai do seu cardápio.', ask: 'O que você *não come?*', art: 'comer', go: avoid.length || restr.trim() ? 'Continuar' : 'Como de tudo',
      body: <>{many(AVOID.map(([k]) => k), avoid, (v) => set({ avoid: v }))}<Gap h={18} /><Field label="Outra restrição" value={restr} onChangeText={(v) => set({ restr: v })} placeholder="Outra restrição ou alergia" />{restr.trim() ? <Note style={{ marginTop: 12 }}>O que você escreve fica anotado, mas não filtra o cardápio. Confira os ingredientes.</Note> : null}</> },
    sono: { say: 'Nada é marcado nesse horário.', ask: 'E a sua *noite?*', art: 'dormir', mood: 'sono', error: draft.bed === draft.wake ? 'Escolha horários diferentes.' : '',
      body: <View style={{ gap: 10 }}><Hora label="Deito às" value={draft.bed} onChange={(v) => set({ bed: v })} /><Hora label="Acordo às" value={draft.wake} onChange={(v) => set({ wake: v })} />
        {preview.settings ? <Note style={{ marginTop: 8 }}>{preview.inBedMin < 420 ? `São ${fmt1(preview.inBedMin / 60).replace(',0', '')} horas na cama. A referência para adultos é dormir 7 ou mais, e essa fica como sua meta.` : `São ${fmt1(preview.inBedMin / 60).replace(',0', '')} horas de sono.`}</Note> : null}</View> },
    estudo: { say: 'Vira um bloco no seu dia.', ask: 'Que horas você *estuda?*', art: 'ler', body: <Hora label="Começo às" value={draft.studyAt} onChange={(v) => set({ studyAt: v })} /> },
    trabalho: { say: 'Nada é marcado em cima.', ask: 'Tem trabalho ou aula em *horário fixo?*', art: 'trabalhar', error: preview.error ?? '',
      body: <View style={{ gap: 10 }}><Row accessibilityRole="radiogroup" style={{ gap: 10 }}>{([[false, 'Não tenho'], [true, 'Tenho']] as const).map(([yes, label]) => { const on = !!draft.workStart === yes; return <Press key={label} box={{ flex: 1 }} accessibilityRole="radio" aria-checked={on} onPress={() => { tap(); set(yes ? { workStart: draft.workStart || '09:00', workEnd: draft.workEnd || '18:00' } : { workStart: '', workEnd: '' }); }}
        style={{ minHeight: 60, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.accent : colors.surface2 }}><Txt size={17} weight="semibold">{label}</Txt></Press>; })}</Row>
        {draft.workStart ? <><Reveal><Hora label="Começa às" value={draft.workStart} onChange={(v) => set({ workStart: v })} /></Reveal><Reveal i={1}><Hora label="Termina às" value={draft.workEnd} onChange={(v) => set({ workEnd: v })} /></Reveal></> : null}</View> },
  };
  const cur = at === 'fim' ? undefined : steps[at];

  const next = () => {
    if (!cur) return void finish();
    if (cur.error) return setError(cur.error);
    // A régua mostra uma sugestão: continuar aceita o que está na tela.
    advance(at === 'idade' ? { age } : at === 'altura' ? { height } : at === 'peso' ? { weight } : at === 'meta' ? { target } : {});
  };
  const finish = async (last: Setup = draft) => {
    const missing = order.find((k) => k !== 'fim' && steps[k].error);
    if (missing && missing !== 'fim' && missing !== at) { set({ at: missing }); return setError(steps[missing].error!); }
    const { goal, sex, type, muscles, days, avoid, restr, weight: w, height: h } = last; const known = !!h && !!w; const kg = num(w || weight);
    if (saving || !preview.settings) return;
    const previous = getState().data.profile.me;
    const profile: Profile = {
      bodyKnown: false, ...previous, id: 'me', name: name.trim(), ageYears: num(age),
      // Sem treino e sem dieta nada físico é perguntado nem inventado.
      // Sem peso ou altura, as metas usam valores de referência e ficam marcadas como aproximadas.
      ...(area === 'treino' ? { goal } : physical ? { sex, goal, level: last.level, heightCm: num(h || height), weightKg: kg, targetWeightKg: known && goal !== 'manutencao' ? num(last.target || target) : kg, bodyKnown: known } : {}),
      trainingType: type, place: last.place, experience: last.experience,
      priorityMuscles: type === 'musculacao' ? muscles : [], trainingDays: days.length ? days : initial.days,
      avoid, otherRestriction: restr.trim(), restrictions: [...avoid.map((a) => `sem ${a.toLowerCase()}`), restr.trim()].filter(Boolean).join(', ') || 'Sem restrições',
      trainingTimeMin: parseHM(draft.trainAt) ?? previous?.trainingTimeMin ?? 1140,
      studyTimeMin: parseHM(draft.studyAt) ?? previous?.studyTimeMin ?? 1245,
    };
    setSaving(true);
    try {
      const current = getState().data.settings.main;
      await seedFromOnboarding(profile, area && current ? { ...current, modules: draft.modules } : preview.settings);
      if (area) { await savePrefs({}, KINDS[area]); getState().showToast(area === 'treino' ? 'Treino faz parte do seu dia.' : 'Alimentação faz parte do seu dia.'); leaveTo('/configuracoes/areas'); return; }
      await setMeta(DRAFT_KEY, null);
      getState().setOnboarded(true);
      router.replace('/hoje');
    } catch {
      setError('Não foi possível concluir. Verifique o espaço livre e tente novamente.');
    } finally { setSaving(false); }
  };
  const leave = async () => { if (saving) return; await getState().reset(); router.replace('/welcome'); };

  const goals = macroTargets({ sex, ageYears: num(age), heightCm: num(height), weightKg: num(weight) }, draft.level, goal);
  const stats = ([
    modules.treino && ['treinos por semana', String(days.length)], modules.dieta && ['kcal por dia', fmtInt(goals.kcal)], modules.dieta && ['de proteína', `${goals.proteinG} g`],
    modules.sono && preview.settings && ['horas de sono', fmt1(preview.settings.sleepGoalMin / 60).replace(',0', '')], modules.estudos && ['estudo', draft.studyAt],
  ] as (false | [string, string])[]).filter((x) => !!x).slice(0, 3);
  const stage = Math.round(Math.max(112, Math.min(210, tall * 0.25)));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, width: '100%', maxWidth: 480, alignSelf: 'center' }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Row style={{ paddingLeft: 8, paddingRight: 22, minHeight: 52, gap: 8 }}>
          {index > 0 || editing ? <IconButton label="Voltar" name="chevron-back" onPress={back} /> : <View style={{ width: 14 }} />}
          <Row accessible accessibilityRole="progressbar" accessibilityLabel={`Pergunta ${Math.min(index + 1, bars.length)} de ${bars.length}`} style={{ flex: 1, gap: 3 }}>
            {bars.map((k, i) => <View key={k} style={{ flex: 1, height: i === index ? 14 : 8, borderRadius: 2, backgroundColor: i < index ? colors.accent : i === index ? colors.text : colors.surface3 }} />)}
          </Row>
          {!index && !editing ? <Pressable accessibilityRole="button" onPress={leave} hitSlop={12}><Muted size={14}>Sair</Muted></Pressable> : null}
        </Row>
        {/* O palco fica: só a figura troca. A pergunta sempre nasce no mesmo lugar. */}
        {cur ? <View style={{ height: stage, marginHorizontal: 16, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.accent }}>
          <Palco move={cur.art} art={stage - 8} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, paddingTop: 0, paddingBottom: 0 }} />
          <View pointerEvents="box-none" style={{ position: 'absolute', left: 14, top: 14, right: stage - 24 }}>
            <Reveal key={at} from="escala" style={{ alignSelf: 'flex-start' }}><View style={{ backgroundColor: colors.bg, borderRadius: radius.md, borderBottomLeftRadius: 2, paddingHorizontal: 12, paddingVertical: 8 }}><Txt size={14} weight="semibold">{cur.say}</Txt></View></Reveal>
          </View>
          <PyreFace mood={cur.mood ?? 'normal'} play size={Math.min(84, stage * 0.46)} style={{ position: 'absolute', left: 10, bottom: 4 }} />
        </View> : null}
        <ScrollView ref={scroll} style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 20, paddingBottom: 24 }}>
          <Slide key={at} dir={dir}>
            {cur ? <><Ask size={width < 360 ? 31 : 36}>{cur.ask}</Ask><Gap h={20} />{cur.body}</> : <>
              <Ask>{`Pronto, *${first}!*`}</Ask><Muted style={{ marginTop: 6, marginBottom: 20 }}>Essa é a sua carteirinha. Ela muda junto com você.</Muted>
              <Carteira name={first} move={modules.treino ? figureFor({ trainingType: type, place: draft.place, priorityMuscles: muscles }) : modules.estudos ? 'ler' : 'vencer'} days={modules.treino ? days : []} stats={stats} />
              <Row style={{ marginTop: 16, gap: 14 }}><PyreFace mood="feliz" size={92} /><Muted size={13} style={{ flex: 1 }}>{known || !physical ? '' : 'Sem peso e altura, uso valores de referência. '}Dá para mudar tudo em Configurações. São estimativas e não substituem um profissional.</Muted></Row>
            </>}
          </Slide>
        </ScrollView>
        <View style={{ paddingHorizontal: 22, paddingTop: 10, paddingBottom: 14, gap: 4 }}>
          {error ? <Txt accessibilityRole="alert" size={14} color={colors.danger} style={{ marginBottom: 8 }}>{error}</Txt> : null}
          {cur?.pick ? null : <Button testID="seguir" title={cur ? cur.go ?? 'Continuar' : 'Entrar no PYRE'} loading={saving} onPress={next} />}
          {cur?.skip ? <Button title="Prefiro não dizer" variant="outline" small plain onPress={() => advance(cur.skip!())} /> : null}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** A pergunta nova entra pelo lado para onde a pessoa está indo. */
function Slide({ dir, children }: { dir: 1 | -1; children: React.ReactNode }) {
  const reduced = useContext(Reduced);
  const t = useRef(new Animated.Value(reduced ? 0 : 1)).current;
  useEffect(() => { if (reduced) { t.setValue(0); return; } const a = Animated.spring(t, { toValue: 0, speed: 20, bounciness: 3, useNativeDriver: Platform.OS !== 'web' }); a.start(); return () => a.stop(); }, [t, reduced]);
  return <Animated.View style={{ opacity: t.interpolate({ inputRange: [0, 1], outputRange: [1, 0], extrapolate: 'clamp' }), transform: [{ translateX: Animated.multiply(t, 70 * dir) }] }}>{children}</Animated.View>;
}
