import { sheetOf } from '@/engines/routine';
import { compatibleMeals } from '@/state/taco';
import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Path, Rect } from 'react-native-svg';
import { isDue, nutrientsOf } from '@/engines';
import type { Activity } from '@/engines/activityContext';
import type { Block } from '@/engines/types';
import { useStore } from '@/state/store';
import { dur, fmtInt, hm } from '@/state/time';
import { Bar, Button, Card, Gap, Icon, type IconName, Muted, Row, Txt } from './components';
import { openBlock, type useNow } from './hooks';
import { colors } from './theme';

// Motivos decorativos. A barra abaixo representa apenas medidas registradas ou tempo de agenda.
const visuals: Record<Activity, [IconName, string]> = {
  Musculação: ['barbell-outline', 'M10 9v22m10-22v22m10-22v22m10-22v22m10-22v22'],
  Corrida: ['walk-outline', 'M6 32l12-14 10 5 13-16 12 4m-9-6 9 6-6 8'],
  Ciclismo: ['bicycle-outline', 'M3 34 21 11l8 9L40 5l17 29H3Zm29-18 7 4 5-6'],
  Natação: ['water-outline', 'M2 12q7-8 14 0t14 0t14 0t14 0M2 21q7-8 14 0t14 0t14 0M2 30q7-8 14 0t14 0t14 0'],
  Futebol: ['football-outline', 'M4 5h52v30H4ZM30 5v30M4 14h7v12H4m52 0h-7V14h7M30 13a7 7 0 1 0 .1 0'],
  Boxe: ['hand-left-outline', 'M7 26V12m9 19V7m9 25V8m9 20V12m9 19V7m9 19V14'],
  Yoga: ['body-outline', 'M30 3a17 17 0 1 0 .1 0M30 10a10 10 0 1 0 .1 0M30 17a3 3 0 1 0 .1 0'],
  Caminhada: ['footsteps-outline', 'M14 33v-4m3-6v-4m14 6v-4m1-7v-4m13 6v-4m1-7V3'],
  Leitura: ['book-outline', 'M5 6h16l9 5 9-5h16v25H39l-9 5-9-5H5ZM30 11v25M11 14h9m-9 7h9m20-7h9m-9 7h9'],
  Revisão: ['albums-outline', 'M9 27V6h32m-24 9h34v20H17ZM27 24l5 5 9-9'],
  Simulado: ['grid-outline', 'M10 9h8m8 0h8m8 0h8M10 20h8m8 0h8m8 0h8M10 31h8m8 0h8m8 0h8'],
  Programação: ['code-slash-outline', 'M17 10 5 20l12 10M42 10l12 10-12 10M35 4 24 36'],
  Videoaula: ['play-circle-outline', 'M30 3a17 17 0 1 0 .1 0M26 12l12 8-12 8Z'],
  Redação: ['create-outline', 'M6 6h32M6 15h24M6 24h14M6 33h13M29 32l2-8L48 7l6 6-17 17Z'],
  Idiomas: ['language-outline', 'M4 17v6m8-12v18m8-13v8m8-20v32m8-25v18m8-15v12m8-9v6'],
  Pesquisa: ['search-outline', 'M33 32H9V5h30v9M16 13h13m-13 8h6M38 15a8 8 0 1 0 .1 0M44 29l9 8'],
  'Reunião individual': ['people-outline', 'M19 5a7 7 0 1 0 .1 0M41 5a7 7 0 1 0 .1 0M6 34q11-22 24 0 13-22 24 0'],
  'Reunião diária': ['list-outline', 'M7 9h6m9 0h30M7 20h6m9 0h19M7 31h6m9 0h13'],
  Apresentação: ['easel-outline', 'M7 5h46v24H7ZM30 29v8m-8 0h16M18 23v-4m12 4V13m12 10V9'],
  Presencial: ['location-outline', 'M4 33h14V20h15V9h9M50 3a6 6 0 1 0 .1 0M50 15v8'],
  Entrevista: ['id-card-outline', 'M10 9h40v26H10ZM25 3h10v9H25ZM30 16a4 4 0 1 0 .1 0M21 31q9-11 18 0'],
  Planejamento: ['calendar-outline', 'M7 8h46v27H7ZM18 3v10m24-10v10M7 17h46M18 26h12'],
  Oficina: ['construct-outline', 'M8 4h18v13H8Zm26 0h18v13H34ZM8 23h18v13H8Zm26 0h18v13H34Z'],
  Retrospectiva: ['refresh-outline', 'M11 16a16 16 0 1 1 4 17M10 6v11h11M29 11v10l8 4'],
  Almoço: ['restaurant-outline', 'M30 3a17 17 0 1 0 .1 0M30 9a11 11 0 1 0 .1 0M5 5v30M55 5v30'],
  Hidratação: ['water-outline', 'M30 3Q6 33 30 36Q54 33 30 3ZM23 25q0 4 6 5'],
  Sono: ['moon-outline', 'M43 29A16 16 0 0 1 25 4a17 17 0 1 0 18 25ZM40 7h8l-8 9h8'],
  Foco: ['timer-outline', 'M30 9a14 14 0 1 0 .1 0M25 3h10m-5 6V3m0 13v7l6 2M42 11l4-4'],
  Compras: ['cart-outline', 'M4 5h7l6 21h28l7-15H14M21 32a2 2 0 1 0 .1 0M42 32a2 2 0 1 0 .1 0'],
  Pausa: ['cafe-outline', 'M9 15h33v7q0 12-12 12h-9Q9 34 9 22ZM42 16h6a5 5 0 0 1 0 10h-6M19 4v5m12-5v5'],
  Viagem: ['airplane-outline', 'M4 23l21-9 3-11h4l3 11 21 9v5l-22-5v8l5 4H21l5-4v-8L4 28Z'],
  Projeto: ['layers-outline', 'M5 12 30 3l25 9-25 9ZM5 20l25 9 25-9M5 28l25 9 25-9'],
};

type Clock = ReturnType<typeof useNow>;

export function ActivityContextCard({ block, activity, now }: { block: Block | null; activity?: Activity; now: Clock }) {
  const data = useStore(s => s.data);
  const settings = data.settings.main;
  const kind = block?.kind;
  const context = activity;
  const [icon, path] = context ? visuals[context] : [kind === 'refeicao' ? 'restaurant-outline' : 'calendar-outline', ''] as const;
  const live = block && block.start <= now.min;
  let value = block ? hm(block.start) : 'Sem horário';
  let detail = block ? (block.subtitle || block.durationMin + ' min') : 'Nenhum bloco previsto até o fim do dia.';
  let progress = live ? (now.min - block.start) / block.durationMin : undefined;
  let segments = 0;
  let action = 'Abrir agenda';
  let open = block ? () => openBlock(block) : () => router.push('/agenda');

  if (kind === 'treino' && block) {
    const id = sheetOf(block.id);
    const session = Object.values(data.sessions).find(s => s.templateId === id && s.date === now.date && !s.endedAt);
    action = session ? 'Retomar treino' : 'Abrir treino';
    if (session?.sets.length) {
      const done = session.sets.filter(s => s.done).length;
      value = done + ' / ' + session.sets.length;
      detail = 'Séries concluídas';
      progress = done / session.sets.length;
      segments = Math.min(session.sets.length, 12);
    }
  } else if (context === 'Hidratação' && settings?.modules.dieta && settings.goals.waterMl) {
    const ml = data.water[now.date]?.ml ?? 0;
    value = fmtInt(ml) + ' ml';
    detail = 'Meta diária de ' + fmtInt(settings.goals.waterMl) + ' ml';
    progress = ml / settings.goals.waterMl;
    segments = 8;
    action = 'Registrar água';
    open = () => router.push('/dieta');
  } else if (context === 'Sono' && settings?.modules.sono) {
    value = hm(settings.bedtimeMin);
    detail = 'Dormir · acordar às ' + hm(settings.wakeMin);
    action = 'Abrir sono';
    open = () => router.push('/sono');
  } else if (context === 'Revisão' && settings?.modules.estudos) {
    const cards = Object.values(data.cards);
    const due = cards.filter(c => isDue(c, now.ms)).length;
    value = String(due);
    detail = 'Cartões pendentes agora';
    action = due ? 'Revisar cartões' : 'Abrir estudos';
    open = () => router.push(due ? '/estudos/revisao' : '/estudos');
  } else if (kind === 'estudo' || kind === 'leitura' || (context === 'Foco' && settings?.modules.estudos)) {
    const minutes = Object.values(data.study_sessions).filter(s => s.date === now.date).reduce((total, s) => total + s.minutes, 0);
    value = dur(minutes);
    detail = 'Estudo registrado hoje';
    action = 'Abrir estudos';
    open = () => router.push('/estudos');
  } else if (kind === 'refeicao' && block) {
    const meal = compatibleMeals(Object.values(data.mealplan), data.profile.me?.avoid).find(m => m.id === block.id.replace(/^meal-/, ''));
    if (meal) {
      value = fmtInt(nutrientsOf(meal.option.items).kcal) + ' kcal';
      detail = 'Planejado · ' + meal.option.title;
    }
    action = 'Registrar refeição';
  } else if (context === 'Compras' && settings?.modules.dieta) {
    const items = compatibleMeals(Object.values(data.mealplan), data.profile.me?.avoid).flatMap(m => m.option.items.map(i => i.food.id));
    value = new Set(items).size + ' itens';
    detail = 'Ingredientes do plano semanal';
    action = 'Ver lista';
    open = () => router.push('/dieta/plano');
  } else if (context === 'Projeto' && !block) {
    const tasks = Object.values(data.routines).filter(r => r.kind === 'task' && !r.paused && !r.done.length);
    value = String(tasks.length);
    detail = 'Tarefas em aberto no planejamento';
    action = 'Ver tarefas';
    open = () => router.push('/planejamento');
  }

  const filled = Math.floor((progress ?? 0) * segments);
  return <Card>
    <Row style={{ gap: 8 }}>
      <Icon name={icon} size={20} />
      <Txt style={{ flex: 1 }} weight="semibold">{context ?? block?.title ?? 'Tempo livre'}</Txt>
      <Muted size={12} num>{block ? (live ? 'Agora' : 'Próximo') + ' · ' + hm(block.start) : 'Hoje'}</Muted>
    </Row>
    <Gap h={16} />
    {block && context && block.title !== context && <Txt weight="medium">{block.title}</Txt>}
    <Row style={{ gap: 8 }}>
      <Txt size={28} num weight="bold" style={{ flex: 1 }}>{value}</Txt>
      {segments > 0 ? <Svg width={64} height={44} viewBox="0 0 64 44" aria-hidden>
        {Array.from({ length: segments }, (_, index) => {
          const columns = context === 'Hidratação' ? 4 : segments;
          const x = index % columns * 64 / columns;
          const height = context === 'Hidratação' ? 18 : 38;
          return <Rect key={index} x={x} y={3 + Math.floor(index / columns) * 20} rx={2}
            width={64 / columns - 2} height={height} fill={index < filled ? colors.accent : colors.borderStrong} />;
        })}
      </Svg> : !!path && <Svg width={64} height={44} viewBox="0 0 60 40" aria-hidden>
        <Path d={path} stroke={colors.accent} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Svg>}
    </Row>
    <Muted size={13}>{detail}</Muted>
    {!segments && progress !== undefined && <><Gap h={12} /><Bar value={progress} /></>}
    <Gap h={16} />
    <Button small title={action} onPress={open} iconRight="arrow-forward" />
  </Card>;
}
