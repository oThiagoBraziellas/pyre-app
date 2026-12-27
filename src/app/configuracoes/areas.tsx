import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { macroTargets, MIN_KCAL } from '@/engines';
import { onePerDate } from '@/engines/health';
import type { Goal } from '@/engines/types';
import type { ModuleKey, Profile } from '@/state/models';
import { mealsFor, resizeMealPlan } from '@/state/plan';
import { KINDS, savePrefs } from '@/state/prefs';
import { MODULES } from '@/state/setup';
import { useList, useStore } from '@/state/store';
import { AVOID } from '@/state/taco';
import { dur, fmt1, fmtInt } from '@/state/time';
import { Button, Field, Gap, Muted, Screen, Section, TopBar } from '@/ui/components';
import { goBack } from '@/ui/nav';
import { activeAreas, shortcuts } from '@/ui/navigation/destinations';
import { Choices, EditSheet, Picks, SwitchRow, ValueRow } from '@/ui/settings';

type Editing = 'tabs' | 'goal' | 'how' | 'muscles' | 'targets' | 'avoid' | 'gap' | 'sleep';
const GOALS: [Goal, string][] = [['hipertrofia', 'Ganhar músculo'], ['perda', 'Perder gordura'], ['manutencao', 'Manter o peso'], ['performance', 'Melhorar o desempenho']];
const TYPES: [Profile['trainingType'], string][] = [['musculacao', 'Musculação'], ['corrida', 'Corrida'], ['esportes', 'Preparo para esportes']];
const PLACES: [NonNullable<Profile['place']>, string][] = [['academia', 'Academia'], ['casa', 'Casa, sem aparelho']];
const LEVELS: [NonNullable<Profile['experience']>, string][] = [['iniciante', 'Começando ou voltando'], ['intermediario', 'Há alguns meses'], ['avancado', 'Há anos, com carga']];
const MUSCLES = ['Peito', 'Costas', 'Ombro', 'Bíceps', 'Tríceps', 'Abdômen', 'Quadríceps', 'Posterior', 'Glúteos', 'Panturrilha'].map((m) => [m, m] as const);
const GAPS = [0, 30, 60, 90, 120].map((n) => [n, n ? `${n} min` : 'Sem intervalo'] as const);
const label = <T extends string>(items: [T, string][], v?: T) => items.find(([k]) => k === v)?.[1];
const num = (s: string) => Number(s.replace(/\./g, '').replace(',', '.'));

export default function Areas() {
  const settings = useStore((s) => s.data.settings.main);
  const profile = useStore((s) => s.data.profile.me);
  const plans = useList('mealplan');
  const weights = useList('weight');
  const toast = useStore((s) => s.showToast);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [draft, setDraft] = useState<{ tabs: string[]; goal: Goal; type: Profile['trainingType']; place: NonNullable<Profile['place']>; experience: NonNullable<Profile['experience']>; muscles: string[]; kcal: string; protein: string; fat: number; water: string; avoid: string[]; other: string; gap: number; sleep: number }>();
  if (!settings || !profile) return null;
  const on = settings.modules; const g = settings.goals;
  const set = (patch: Partial<NonNullable<typeof draft>>) => setDraft((d) => d && { ...d, ...patch });
  const open = (e: Editing) => {
    setDraft({ tabs: shortcuts(on, settings.tabs).map((a) => a.key), goal: profile.goal ?? 'manutencao', type: profile.trainingType, place: profile.place ?? 'academia', experience: profile.experience ?? 'iniciante', muscles: profile.priorityMuscles, kcal: g.kcal ? String(g.kcal) : '', protein: g.proteinG ? String(g.proteinG) : '', fat: g.fatG,
      water: g.waterMl ? String(g.waterMl / 1000).replace('.', ',') : '', avoid: profile.avoid ?? [], other: profile.otherRestriction ?? '', gap: settings.mealGapMin ?? 0, sleep: settings.sleepGoalMin });
    setEditing(e);
  };
  const toggle = async (k: ModuleKey, v: boolean) => {
    // Falta um dado que só essa área usa: pergunta só ele e volta para cá.
    if (v && ((k === 'treino' && !profile.goal) || (k === 'dieta' && !profile.sex))) return router.push({ pathname: '/onboarding', params: { module: k } });
    await savePrefs({ settings: { modules: { ...on, [k]: v } } }, KINDS[k]);
    toast(v ? `${MODULES.find(([m]) => m === k)![1]} faz parte do seu dia.` : 'Área desligada. Seus registros continuam guardados.');
  };
  const last = [...onePerDate(weights).values()].sort((a, b) => b.date.localeCompare(a.date))[0]?.kg ?? profile.weightKg;
  const { sex, heightCm, level } = profile;
  const estimate = profile.bodyKnown !== false && sex && heightCm && last && level && profile.goal ? () => {
    const t = macroTargets({ sex, heightCm, weightKg: last, ageYears: profile.ageYears }, level, profile.goal!);
    set({ kcal: String(t.kcal), protein: String(t.proteinG), fat: t.fatG, water: String(t.waterMl / 1000).replace('.', ',') });
  } : null;

  const save = async (): Promise<string | void> => {
    if (!draft) return;
    if (editing === 'tabs') await savePrefs({ settings: { tabs: draft.tabs } });
    if (editing === 'goal') await savePrefs({ profile: { goal: draft.goal } });
    if (editing === 'how') await savePrefs({ profile: { trainingType: draft.type, place: draft.place, experience: draft.experience } });
    if (editing === 'muscles') await savePrefs({ profile: { priorityMuscles: draft.muscles } });
    if (editing === 'gap') await savePrefs({ settings: { mealGapMin: draft.gap } });
    if (editing === 'sleep') await savePrefs({ settings: { sleepGoalMin: draft.sleep } });
    if (editing === 'avoid') {
      const other = draft.other.trim();
      await savePrefs({ profile: { avoid: draft.avoid, otherRestriction: other, restrictions: [...draft.avoid.map((x) => `sem ${x.toLowerCase()}`), other].filter(Boolean).join(', ') || 'Sem restrições' }, meals: g.kcal ? mealsFor(plans, g.kcal, draft.avoid) : [] }, KINDS.dieta);
    }
    if (editing === 'targets') {
      const kcal = num(draft.kcal); const proteinG = num(draft.protein); const waterMl = Math.round(num(draft.water) * 1000);
      if (!(kcal >= MIN_KCAL && kcal <= 8000)) return `Use de ${fmtInt(MIN_KCAL)} a 8.000 kcal. Abaixo disso, só com acompanhamento profissional.`;
      if (!(proteinG > 20 && proteinG * 4 + draft.fat * 9 <= kcal)) return 'Essa proteína não cabe nas calorias do dia.';
      if (!(waterMl >= 500 && waterMl <= 8000)) return 'Informe a água em litros, de 0,5 a 8.';
      await savePrefs({ settings: { goals: { ...g, kcal, proteinG, fatG: draft.fat, waterMl, carbsG: Math.max(0, Math.round((kcal - proteinG * 4 - draft.fat * 9) / 4)) } }, meals: kcal === g.kcal ? [] : resizeMealPlan(plans, kcal, profile.avoid) }, KINDS.dieta);
    }
    toast('Salvo.');
  };
  const TITLE: Record<Editing, [string, string?]> = {
    tabs: ['Atalhos na barra', 'Até dois, na ordem em que você tocar. Os outros ficam em Áreas.'],
    goal: ['Objetivo', 'Suas metas e fichas atuais não mudam sozinhas.'], how: ['Como você treina', 'Vale para as próximas fichas. As atuais continuam.'], muscles: ['Músculos com reforço', 'Até três. Vale para as próximas fichas.'],
    targets: ['Metas diárias', 'Mudar as calorias ajusta as porções do cardápio.'], avoid: ['O que você não come', 'Refeições com esses alimentos são trocadas.'], gap: ['Entre comer e treinar', 'Quanto tempo você prefere esperar. O plano do dia respeita esse intervalo.'], sleep: ['Meta de sono'],
  };
  return <Screen>
    <TopBar title="Áreas e metas" onBack={() => goBack('/configuracoes')} />
    {MODULES.map(([k, l]) => <SwitchRow key={k} label={l} value={on[k]} onChange={(v) => toggle(k, v)} />)}

    {activeAreas(on).length ? <ValueRow title="Atalhos na barra" value={shortcuts(on, settings.tabs).map((a) => a.title).join(', ') || 'Só Hoje, Áreas e Perfil'} onPress={() => open('tabs')} /> : null}

    {on.treino || on.dieta ? <><Section title="Metas" /><ValueRow title="Objetivo" value={label(GOALS, profile.goal) ?? 'Não informado'} onPress={() => open('goal')} /></> : null}
    {on.treino ? <><Section title="Treino" />
      <ValueRow title="Como você treina" value={[label(TYPES, profile.trainingType), profile.trainingType === 'musculacao' && label(PLACES, profile.place), label(LEVELS, profile.experience)].filter(Boolean).join(' · ')} onPress={() => open('how')} />
      {profile.trainingType === 'musculacao' ? <ValueRow title="Músculos com reforço" value={profile.priorityMuscles.join(', ') || 'Corpo todo por igual'} onPress={() => open('muscles')} /> : null}
      <ValueRow title="Fichas e programas" onPress={() => router.push('/treino/programas')} /></> : null}
    {on.dieta ? <><Section title="Alimentação" />
      <ValueRow title="Metas diárias" value={g.kcal ? `${fmtInt(g.kcal)} kcal · ${g.proteinG} g de proteína · ${fmt1(g.waterMl / 1000)} L de água${profile.bodyKnown === false ? ' · aproximadas' : ''}` : 'Sem meta'} onPress={() => open('targets')} />
      <ValueRow title="O que você não come" value={[...(profile.avoid ?? []), profile.otherRestriction].filter(Boolean).join(', ') || 'Nada informado'} onPress={() => open('avoid')} />
      {on.treino ? <ValueRow title="Entre comer e treinar" value={settings.mealGapMin ? `${settings.mealGapMin} min` : 'Sem intervalo'} onPress={() => open('gap')} /> : null}</> : null}
    {on.sono ? <><Section title="Sono" /><ValueRow title="Meta de sono" value={dur(settings.sleepGoalMin)} onPress={() => open('sleep')} /></> : null}

    <Section title="Ajustes do dia" />
    <SwitchRow label="Sugestões do dia" note="Desligadas, o plano fica como está. Avisos de segurança continuam." value={settings.brain !== false} onChange={(brain) => savePrefs({ settings: { brain } })} />
    <ValueRow title="Como o plano foi ajustado" value="Registros usados e o que você escolheu" onPress={() => router.push('/cerebro')} />

    <EditSheet title={TITLE[editing ?? 'goal'][0]} note={TITLE[editing ?? 'goal'][1]} visible={!!editing} onClose={() => setEditing(null)} onSave={save}>
      {!draft ? null : editing === 'tabs' ? <Picks items={activeAreas(on).map((a) => [a.key as string, a.title] as const)} value={draft.tabs} max={2} onChange={(tabs) => set({ tabs })} /> : editing === 'goal' ? <Choices items={GOALS} value={draft.goal} onChange={(goal) => set({ goal })} />
        : editing === 'how' ? <><Muted size={14}>Tipo</Muted><Gap h={8} /><Choices items={TYPES} value={draft.type} onChange={(type) => set({ type })} />
          {draft.type === 'musculacao' ? <><Gap h={16} /><Muted size={14}>Lugar</Muted><Gap h={8} /><Choices items={PLACES} value={draft.place} onChange={(place) => set({ place })} /></> : null}
          <Gap h={16} /><Muted size={14}>Experiência</Muted><Gap h={8} /><Choices items={LEVELS} value={draft.experience} onChange={(experience) => set({ experience })} /></>
        : editing === 'muscles' ? <Picks items={MUSCLES} value={draft.muscles} max={3} onChange={(muscles) => set({ muscles })} />
        : editing === 'gap' ? <Choices items={GAPS} value={draft.gap} onChange={(gap) => set({ gap })} />
        : editing === 'sleep' ? <Choices items={[360, 390, 420, 450, 480, 510, 540, 600].concat([360, 390, 420, 450, 480, 510, 540, 600].includes(draft.sleep) ? [] : [draft.sleep]).sort((a, b) => a - b).map((n) => [n, dur(n)] as const)} value={draft.sleep} onChange={(sleep) => set({ sleep })} />
        : editing === 'avoid' ? <><Picks items={AVOID.map(([k]) => [k, k] as const)} value={draft.avoid} onChange={(avoid) => set({ avoid })} /><Gap h={16} /><Muted size={14}>Outra restrição ou alergia</Muted><Gap h={6} /><Field label="Outra restrição ou alergia" value={draft.other} onChangeText={(other) => set({ other })} maxLength={120} /><Muted size={13} style={{ marginTop: 6 }}>Este texto fica anotado, mas não filtra o cardápio. Confira os ingredientes.</Muted></>
        : <View style={{ gap: 6 }}>
          <Muted size={14}>Calorias (kcal)</Muted><Field label="Calorias por dia" value={draft.kcal} onChangeText={(kcal) => set({ kcal })} keyboardType="numeric" /><Gap h={6} />
          <Muted size={14}>Proteína (g)</Muted><Field label="Proteína em gramas" value={draft.protein} onChangeText={(protein) => set({ protein })} keyboardType="numeric" /><Gap h={6} />
          <Muted size={14}>Água (litros)</Muted><Field label="Água em litros" value={draft.water} onChangeText={(water) => set({ water })} keyboardType="decimal-pad" /><Gap h={6} />
          {estimate ? <Button title="Preencher com a estimativa" variant="ghost" small onPress={estimate} /> : <Muted size={13}>Para o PYRE estimar suas metas, informe altura em Editar perfil e um peso em Evolução.</Muted>}
          <Muted size={13}>É uma estimativa e não substitui um profissional.</Muted></View>}
    </EditSheet>
  </Screen>;
}
