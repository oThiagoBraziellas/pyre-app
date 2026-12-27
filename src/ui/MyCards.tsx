import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { bests } from '@/engines';
import { onePerDate, weightsByDate } from '@/engines/health';
import type { ModuleKey } from '@/state/models';
import { exerciseByName } from '@/state/catalog';
import { consumedOn, templateForDay } from '@/state/plan';
import { useList, useStore } from '@/state/store';
import { dur, fmt1, hm, weekOf, weekdayOf } from '@/state/time';
import { Icon, Button, Card, Gap, IconButton, Muted, Row, Section, Sheet, Toggle, Txt } from './components';
import { Figure, type ArtKey } from './figure';
import { useNow, useSleepState } from './hooks';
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
  const kg = weights[weights.length - 1]?.kg ?? (me.bodyKnown===false ? undefined : me.weightKg); const left = kg && me.targetWeightKg ? me.targetWeightKg - kg : 0;
  const all: Mine[] = [
    { id: 'treino', name: 'Treino de hoje', module: 'treino', art: trained ? 'vencer' : today ? first ?? 'agachamento' : 'folga', value: trained ? 'Feito' : today ? template?.title ?? 'Escolher' : 'Descanso', note: trained ? 'Sessão concluída' : today && !template ? 'Monte sua primeira ficha' : today && template ? `${template.exercises.length} exercícios · ~${template.estMin} min` : 'Também faz parte do plano', to: '/treino' },
    { id: 'proteina', name: 'Proteína', module: 'dieta', art: missing > 0 ? 'cozinhar' : 'comer', value: !g.proteinG ? Math.round(eaten.proteinG)+' g' : missing > 0 ? `${missing} g` : 'Fechada', note: !g.proteinG ? 'Registrado hoje' : missing > 0 ? 'de proteína para hoje' : 'Proteína do dia', to: missing > 0 ? '/dieta/receitas' : '/dieta' },
    { id: 'agua', name: 'Água', module: 'dieta', art: 'beber', value: !g.waterMl ? water+' ml' : water >= g.waterMl ? 'Fechada' : `${fmt1(Math.max(0, g.waterMl - water) / 1000)} L`, note: !g.waterMl ? 'Registrado hoje' : water >= g.waterMl ? 'Água do dia' : 'de água até a meta', to: '/dieta' },
    { id: 'sono', name: 'Sono', module: 'sono', art: 'dormir', value: sleep?.night ? dur(sleep.night.minutes) : nights ? 'Anotar' : hm(settings.bedtimeMin), note: sleep?.night ? 'na última noite' : nights ? 'a última noite' : 'sua hora de deitar', to: '/sono' },
    { id: 'estudo', name: 'Estudo', module: 'estudos', art: 'esperar', value: studied ? `${studied} min` : 'Iniciar foco', note: studied ? 'de foco hoje' : 'Escolha uma matéria', to: '/estudos' },
    { id: 'sequencia', name: 'Frequência', module: 'treino', art: 'vencer', value: `${t.perWeek[0]} de ${t.goal}`, note: t.streak.weeks ? `${t.streak.weeks} ${t.streak.weeks === 1 ? 'semana seguida' : 'semanas seguidas'}` : 'treinos nesta semana', to: '/evolucao' },
    { id: 'corrida', name: 'Corrida', module: 'treino', art: 'corrida', value: km ? `${fmt1(km)} km` : 'Correr', note: km ? 'corridos na semana' : 'Livre ou com meta', to: '/corrida' },
    { id: 'recorde', name: 'Recorde', module: 'treino', art: exerciseByName(record?.[0] ?? '')?.key ?? 'terra', value: record ? `${fmt1(record[1].weightKg)} kg` : 'Sua marca', note: record ? record[0] : 'Aparece no primeiro treino com carga', to: '/evolucao' },
    { id: 'peso', name: 'Peso', module: settings.modules.treino ? 'treino' : 'dieta', art: 'balanca', value: kg ? `${fmt1(kg)} kg` : 'Pesar', note: Math.abs(left) >= 0.1 ? `${left < 0 ? 'faltam' : 'ganhar'} ${fmt1(Math.abs(left))} kg` : kg ? 'no último registro' : 'Uma vez por semana', to: '/progresso' },
  ];
  // Sem escolha da pessoa, mostra o que a barra de metas acima ainda não mostra.
  const order = settings.cards ?? (me.trainingType === 'corrida' ? ['corrida', 'sequencia', 'peso'] : ['sequencia', 'recorde', 'peso']);
  const usable = all.filter((c) => !c.module || settings.modules[c.module]);
  return [...order.flatMap((id) => usable.filter((c) => c.id === id)), ...usable.filter((c) => !order.includes(c.id)).map((c) => ({ ...c, id: `-${c.id}` }))];
}

export function MyCards() {
  const mine = useMine();
  const settings = useStore((s) => s.data.settings.main);
  const [edit, setEdit] = useState(false);
  if (!settings || !mine.length) return null;
  const chosen = mine.filter((c) => c.id[0] !== '-'); const off = mine.filter((c) => c.id[0] === '-').map((c) => ({ ...c, id: c.id.slice(1) }));
  // Cartão de módulo desligado continua guardado, para voltar no lugar quando o módulo voltar.
  const known = new Set(mine.map((c) => c.id.replace('-', '')));
  const save = (ids: string[]) => void useStore.getState().put('settings', { ...settings, cards: [...ids, ...(settings.cards ?? []).filter((id) => !known.has(id))] });
  const ids = chosen.map((c) => c.id);
  const up = (i: number) => { const n = [...ids]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; save(n); };
  return <View>
    <Section title="Resumo" right={<Button title="Personalizar" variant="ghost" small onPress={() => setEdit(true)} />} />
    {chosen.length ? <View style={{gap:10,marginTop:6}}>
      {chosen.map(c=><Card key={c.id} onPress={()=>router.push(c.to as never)} style={{padding:14}}>
        <Row style={{gap:14}}>
          <Figure move={c.art} size={68} speed={0}/>
          <View style={{flex:1,gap:2}}>
            <Txt size={14} weight="semibold" color={colors.accentSoft}>{c.name}</Txt>
            <Txt weight="bold" size={c.value.length>16?19:24}>{c.value}</Txt>
            <Muted size={13}>{c.note}</Muted>
          </View>
          <Icon name="chevron-forward" size={16} color={colors.textMuted}/>
        </Row>
      </Card>)}
    </View> : <Muted>Escolha o que quer acompanhar.</Muted>}
    <Sheet visible={edit} onClose={() => setEdit(false)}>
      <Txt size={19} weight="semibold">Resumo</Txt><Muted size={14}>Escolha o que aparece e ajuste a ordem.</Muted><Gap h={8} />
      <ScrollView style={{ flexShrink: 1 }}>{[...chosen, ...off].map((c, i) => { const on = i < chosen.length; return <Row key={c.id} style={{ gap: 8, minHeight: 56, borderBottomWidth: 1, borderColor: colors.border }}>
        <Txt weight="medium" style={{ flex: 1 }}>{c.name}</Txt>
        {on && i > 0 ? <IconButton name="arrow-up" label={`Subir ${c.name}`} onPress={() => up(i)} /> : null}
        <Toggle label={c.name} value={on} onChange={(v) => save(v ? [...ids, c.id] : ids.filter((x) => x !== c.id))} />
      </Row>; })}</ScrollView>
      <Gap h={14} /><Button title="Pronto" onPress={() => setEdit(false)} />
    </Sheet>
  </View>;
}
