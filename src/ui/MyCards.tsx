import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { bests, nowBlock } from '@/engines';
import { onePerDate, weightsByDate } from '@/engines/health';
import type { ModuleKey } from '@/state/models';
import { exerciseByName } from '@/state/catalog';
import { consumedOn, templateForDay } from '@/state/plan';
import { useList, useStore } from '@/state/store';
import { dur, fmt1, hm, weekOf, weekdayOf } from '@/state/time';
import { Button, Card, Gap, Icon, IconButton, Muted, Press, Row, Section, Sheet, Toggle, Txt } from './components';
import { Figure, type ArtKey } from './figure';
import { useDayPlan, useNow, useSleepState } from './hooks';
import { Palco } from './Palco';
import { useTraining } from './training';
import { colors } from './theme';

export const BLOCK_ART: Partial<Record<string, ArtKey>> = { refeicao: 'comer', treino: 'agachamento', estudo: 'ler', revisao: 'ler', leitura: 'ler', sono: 'dormir', evento: 'trabalhar' };
interface Mine { id: string; name: string; module?: ModuleKey; art: ArtKey; value: string; note: string; to: string }

/** Cartões feitos só com o que a pessoa anotou. Sem registro, o cartão convida em vez de mostrar zero. */
function useMine(): Mine[] {
  const now = useNow();
  const me = useStore((s) => s.data.profile.me);
  const settings = useStore((s) => s.data.settings.main);
  const water = useStore((s) => s.data.water[now.date]?.ml ?? 0);
  useStore((s) => s.data.meals);
  const t = useTraining(now.date);
  const sleep = useSleepState();
  const studied = useList('study_sessions').filter((x) => x.date === now.date).reduce((n, x) => n + x.minutes, 0);
  const weights = weightsByDate(useList('weight'));
  const nights = [...onePerDate(useList('sleep')).values()].length;
  if (!me || !settings) return [];
  const { template } = templateForDay(now.date, me);
  const first = exerciseByName(template?.exercises[0]?.name ?? '')?.key;
  const eaten = consumedOn(now.date); const g = settings.goals;
  const missing = Math.round(g.proteinG - eaten.proteinG);
  const km = t.runs.filter((r) => weekOf(now.date).includes(r.date)).reduce((n, r) => n + r.metrics.distanceM / 1000, 0);
  const record = Object.entries(bests(t.done.flatMap((s) => s.sets))).filter(([, b]) => b.weightKg > 0).sort((a, b) => (b[1].rm ?? 0) - (a[1].rm ?? 0))[0];
  const trained = t.days.has(now.date); const today = me.trainingDays.includes(weekdayOf(now.date));
  const kg = weights[weights.length - 1]?.kg ?? me.weightKg; const left = kg && me.targetWeightKg ? me.targetWeightKg - kg : 0;
  const all: Mine[] = [
    { id: 'treino', name: 'Treino de hoje', module: 'treino', art: trained ? 'vencer' : today ? first ?? 'agachamento' : 'folga', value: trained ? 'Feito' : today ? template?.title ?? 'Escolher' : 'Descanso', note: trained ? 'Treino de hoje fechado' : today && template ? `${template.exercises.length} exercícios · ~${template.estMin} min` : 'Também faz parte do plano', to: '/treino' },
    { id: 'proteina', name: 'Proteína', module: 'dieta', art: missing > 0 ? 'cozinhar' : 'comer', value: missing > 0 ? `${missing} g` : 'Fechada', note: missing > 0 ? 'de proteína para hoje' : 'Proteína do dia', to: missing > 0 ? '/dieta/receitas' : '/dieta' },
    { id: 'agua', name: 'Água', module: 'dieta', art: 'beber', value: water >= g.waterMl ? 'Fechada' : `${fmt1(Math.max(0, g.waterMl - water) / 1000)} L`, note: water >= g.waterMl ? 'Água do dia' : 'de água até a meta', to: '/dieta' },
    { id: 'sono', name: 'Sono', module: 'sono', art: 'dormir', value: sleep?.night ? dur(sleep.night.minutes) : nights ? 'Anotar' : hm(settings.bedtimeMin), note: sleep?.night ? 'na última noite' : nights ? 'a última noite' : 'sua hora de deitar', to: '/sono' },
    { id: 'estudo', name: 'Estudo', module: 'estudos', art: 'ler', value: studied ? `${studied} min` : hm(me.studyTimeMin), note: studied ? 'de foco hoje' : 'seu horário de estudo', to: '/estudos' },
    { id: 'sequencia', name: 'Sequência', module: 'treino', art: 'vencer', value: `${t.perWeek[0]} de ${t.goal}`, note: t.streak.weeks ? `${t.streak.weeks} ${t.streak.weeks === 1 ? 'semana seguida' : 'semanas seguidas'}` : 'treinos nesta semana', to: '/evolucao' },
    { id: 'corrida', name: 'Corrida', module: 'treino', art: 'corrida', value: km ? `${fmt1(km)} km` : 'Correr', note: km ? 'corridos na semana' : 'Livre ou com meta', to: '/corrida' },
    { id: 'recorde', name: 'Recorde', module: 'treino', art: exerciseByName(record?.[0] ?? '')?.key ?? 'terra', value: record ? `${fmt1(record[1].weightKg)} kg` : 'Sua marca', note: record ? record[0] : 'Aparece no primeiro treino com carga', to: '/evolucao' },
    { id: 'peso', name: 'Peso', art: 'balanca', value: kg ? `${fmt1(kg)} kg` : 'Pesar', note: Math.abs(left) >= 0.1 ? `${left < 0 ? 'faltam' : 'ganhar'} ${fmt1(Math.abs(left))} kg` : kg ? 'no último registro' : 'Uma vez por semana', to: '/progresso' },
  ];
  // Sem escolha da pessoa, quem treina corrida vê corrida antes; os outros veem o recorde.
  const order = settings.cards ?? (me.trainingType === 'corrida' ? ['treino', 'corrida', 'proteina', 'agua', 'sono', 'estudo', 'sequencia'] : ['treino', 'proteina', 'agua', 'sono', 'estudo', 'sequencia', 'recorde']);
  const usable = all.filter((c) => !c.module || settings.modules[c.module]);
  return [...order.flatMap((id) => usable.filter((c) => c.id === id)), ...usable.filter((c) => !order.includes(c.id)).map((c) => ({ ...c, id: `-${c.id}` }))];
}

export function MyCards() {
  const mine = useMine();
  const settings = useStore((s) => s.data.settings.main);
  const [edit, setEdit] = useState(false);
  if (!settings) return null;
  const chosen = mine.filter((c) => c.id[0] !== '-'); const off = mine.filter((c) => c.id[0] === '-').map((c) => ({ ...c, id: c.id.slice(1) }));
  // Cartão de módulo desligado continua guardado, para voltar no lugar quando o módulo voltar.
  const known = new Set(mine.map((c) => c.id.replace('-', '')));
  const save = (ids: string[]) => void useStore.getState().put('settings', { ...settings, cards: [...ids, ...(settings.cards ?? []).filter((id) => !known.has(id))] });
  const ids = chosen.map((c) => c.id);
  const up = (i: number) => { const n = [...ids]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; save(n); };
  return <View>
    <Section title="Seus cartões" right={<Button title="Mudar" variant="ghost" small onPress={() => setEdit(true)} />} />
    {chosen.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, marginTop: 6 }} contentContainerStyle={{ gap: 12, paddingHorizontal: 20 }}>
      {chosen.map((c) => <Press key={c.id} accessibilityRole="button" accessibilityLabel={`${c.name}: ${c.value}, ${c.note}`} onPress={() => router.push(c.to as never)}>
        <Card style={{ width: 158, height: 214, padding: 14, justifyContent: 'space-between' }}>
          <View style={{ alignItems: 'flex-end', marginTop: -4, marginRight: -4 }}><Figure move={c.art} size={104} speed={0.6} /></View>
          <View><Txt size={c.value.length > 11 ? 21 : 28} weight="display" num numberOfLines={2}>{c.value}</Txt><Muted size={13} numberOfLines={2}>{c.note}</Muted></View>
        </Card></Press>)}
    </ScrollView> : <Muted>Nenhum cartão escolhido.</Muted>}
    <Sheet visible={edit} onClose={() => setEdit(false)}>
      <Txt size={19} weight="semibold">Seus cartões</Txt><Muted size={14}>Ligue os que importam e suba os primeiros.</Muted><Gap h={8} />
      <ScrollView style={{ flexShrink: 1 }}>{[...chosen, ...off].map((c, i) => { const on = i < chosen.length; return <Row key={c.id} style={{ gap: 8, minHeight: 56, borderBottomWidth: 1, borderColor: colors.border }}>
        <Txt weight="medium" style={{ flex: 1 }}>{c.name}</Txt>
        {on && i > 0 ? <IconButton name="arrow-up" label={`Subir ${c.name}`} onPress={() => up(i)} /> : null}
        <Toggle label={c.name} value={on} onChange={(v) => save(v ? [...ids, c.id] : ids.filter((x) => x !== c.id))} />
      </Row>; })}</ScrollView>
      <Gap h={14} /><Button title="Pronto" onPress={() => setEdit(false)} />
    </Sheet>
  </View>;
}

/** O próximo bloco do dia, menor que em Hoje. Abre o dia inteiro. */
export function DayCard() {
  const now = useNow();
  const me = useStore((s) => s.data.profile.me);
  const blocks = useDayPlan(now.date)?.blocks ?? [];
  const { block, state } = nowBlock(blocks, now.min, 1440);
  if (!me) return null;
  const done = blocks.filter((b) => b.status === 'feito').length;
  const first = block?.kind === 'treino' ? exerciseByName(templateForDay(now.date, me).template?.exercises[0]?.name ?? '')?.key : undefined;
  const title = block ? block.title.replace(/^Treino \w · /, '').replace(' — ', ' · ') : 'Nada mais por hoje';
  return <Press accessibilityRole="button" accessibilityLabel={`Seu dia. ${title}. Abrir`} onPress={() => router.push('/hoje')}>
    <Palco still move={block ? first ?? BLOCK_ART[block.kind] ?? 'agenda' : 'folga'} art={124} titleSize={32} title={title}
      note={[block ? state === 'agora' ? `Agora, até ${hm(block.start + block.durationMin)}` : `Às ${hm(block.start)}` : null, blocks.length ? `${done} de ${blocks.length} feitos` : null].filter(Boolean).join(' · ')}>
      <Row style={{ minHeight: 34, gap: 4 }}><Txt size={14} weight="bold" color={colors.onPrimary}>Seu dia</Txt><Icon name="chevron-forward" size={16} /></Row>
    </Palco>
  </Press>;
}
