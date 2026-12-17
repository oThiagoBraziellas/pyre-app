import React from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { nowBlock } from '@/engines';
import { consumedOn } from '@/state/plan';
import { useList, useStore } from '@/state/store';
import { fmtInt, greeting, hm, longDate, weekOf } from '@/state/time';
import { DayScore } from '@/ui/components/DayScore';
import { Columns } from '@/ui/layout/Columns';
import { Reveal } from '@/ui/motion';
import { Energy } from '@/ui/Energy';
import { Bar, Button, Card, Gap, Icon, IconButton, IconName, LogoP, Muted, Row, Screen, Txt } from '@/ui/components';
import { openBlock, setBlockStatus, useDayPlan, useNow, useSleepState } from '@/ui/hooks';
import { colors } from '@/ui/theme';

const Shortcut = ({ icon, label, to }: { icon: IconName; label: string; to: string }) => (
  <Pressable accessibilityRole="button" onPress={() => router.push(to as never)} style={{ flex: 1, alignItems: 'center', gap: 6, paddingVertical: 10 }}>
    <Icon name={icon} size={20} color={colors.textMuted} />
    <Txt size={12} color={colors.textMuted}>{label}</Txt>
  </Pressable>
);

export default function Hoje() {
  const now = useNow();
  const compact = useWindowDimensions().width < 390;
  const profile = useStore((s) => s.data.profile.me);
  const settings = useStore((s) => s.data.settings.main);
  const plan = useDayPlan(now.date);
  const sleep = useSleepState();
  const sessions = useList('sessions');
  const studies = useList('study_sessions');
  useStore((s) => s.data.meals);

  const night = useList('sleep').find(n => n.date === now.date);
  const routines = useList('routines').filter(r => !r.paused && (r.kind === 'task' ? !r.done.length : !r.done.includes(now.date)));
  if (!profile || !settings) {
    return <Screen><Gap h={40} /><Txt>Perfil não encontrado.</Txt><Gap /><Button title="Configurar" onPress={() => router.replace('/onboarding')} /></Screen>;
  }

  const week = weekOf(now.date);
  const doneWeek = sessions.filter((x) => x.endedAt && week.includes(x.date)).length;
  const plannedWeek = profile.trainingDays.length;
  const studyMin = studies.filter((x) => week.includes(x.date)).reduce((a, x) => a + x.minutes, 0);
  const blocks = plan?.blocks ?? [];
  const nb = nowBlock(blocks, now.min, 1440);
  const cur = nb.block;
  const eaten = consumedOn(now.date);
  const g = settings.goals;
  const trainBlock = blocks.find((b) => b.kind === 'treino');
  const remaining = blocks.filter(b => b.status === 'pendente');
  const pendingLeft = blocks.some((b) => b.status === 'pendente' && !b.fixed && b.start + b.durationMin <= now.min);

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: 20 }}>
        <Row style={{ paddingTop: 12, gap: compact ? 4 : 8 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Abrir assistente" onPress={() => router.push('/assistente')}
            style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <LogoP size={30} color={colors.accent} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Txt size={compact ? 18 : 21} numberOfLines={2} weight="bold">{greeting(now.min)}, {profile.name.split(' ')[0]}</Txt>
            <Muted size={15}>{longDate(now.date)}</Muted>
          </View>
          <IconButton name="notifications-outline" label="Notificações" onPress={() => router.push('/avisos')} />
          <IconButton name="search-outline" label="Busca global" onPress={() => router.push('/busca')} />
          {!compact && <Pressable onPress={() => router.push('/perfil')} accessibilityRole="button" accessibilityLabel="Meu perfil"
            style={{ width: 44, height: 44, backgroundColor: colors.surface3, borderRadius: 22, justifyContent: 'center' }}>
            <Txt center weight="bold">{profile.name.slice(0,1).toUpperCase()}</Txt>
          </Pressable>}
        </Row>
      </View>
      <View style={{ paddingHorizontal: 20, paddingTop: 20 }}>
        <Columns main={<>
          <Reveal><View>
        {/* Bloco Agora: responde "o que eu faço agora?" */}
        {cur ? (
          <Card highlight>
            <View style={{ alignSelf: 'flex-start', backgroundColor: colors.accent, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 }}>
              <Txt size={13} weight="bold" num>{nb.state === 'agora' ? 'AGORA' : `EM ${nb.startsInMin} MIN`} · {hm(cur.start)} – {hm(cur.start + cur.durationMin)}</Txt>
            </View>
            <Txt size={22} weight="bold" style={{ marginTop: 12 }}>{cur.title}</Txt>
            {cur.subtitle ? <Muted size={15} num>{cur.subtitle}</Muted> : null}
            <Gap h={8} />
            <Muted size={14}>{cur.durationMin} min{cur.fixed ? ' · Horário fixo' : ''}</Muted>
            <Row style={{ gap: 8, marginTop: 16 }}>
              <Button title={cur.status === 'em_andamento' ? 'Continuar' : 'Iniciar'} variant="accent" flex small onPress={() => { setBlockStatus(now.date, cur.id, 'em_andamento', `${cur.title} iniciado.`); openBlock(cur); }} />
              <Button title="Concluir" flex small onPress={() => setBlockStatus(now.date, cur.id, 'feito', `${cur.title} concluído.`)} />
            </Row>
          </Card>
        ) : (
          <Card featured>
            <Txt size={20} weight="semibold">{pendingLeft ? 'Ainda há atividades pendentes' : 'O resto do dia está livre'}</Txt>
            <Gap h={12} />
            {pendingLeft
              ? <Button title="Rever horários" variant="accent" small onPress={() => router.push('/replan')} />
              : <Button title="Planejar uma tarefa" small onPress={() => router.push('/planejamento')} />}
          </Card>
        )}
          </View></Reveal>
          <DayScore blocks={blocks} sleep={settings.modules.sono ? night?.minutes : undefined} goal={settings.sleepGoalMin} />
        {settings.modules.sono && sleep && sleep.readiness.level !== 'normal' ? (
          <Card accent style={{ paddingLeft: 22, marginBottom: 14 }} onPress={() => router.push('/treino')}>
            <Row style={{ gap: 10 }}>
              <Txt style={{ flex: 1 }} num>{sleep.readiness.message}</Txt>
              <Txt weight="semibold" color={colors.accent}>Ver ajuste ›</Txt>
            </Row>
          </Card>
        ) : null}

        {routines.length > 0 && <Pressable accessibilityRole="button" onPress={() => router.push('/planejamento')} style={{ paddingVertical: 12 }}>
          <Muted>{routines.length} pendências · Planejamento</Muted><Txt weight="semibold">{routines[0].title}</Txt>
        </Pressable>}
        {settings.modules.treino && (
          <Card featured style={{ marginTop: 12 }} onPress={() => router.push('/treino')}>
            <View style={{ gap: 8 }}>
              <Muted size={13}>Treino de hoje{trainBlock ? ' · ' + hm(trainBlock.start) : ''}</Muted>
              <Txt size={21} weight="bold">{trainBlock?.title ?? 'Descanso'}</Txt>
              <Row style={{ gap: 6 }}>
                {week.map((date,i) => {
                  const trained = sessions.some(x => x.date === date && x.endedAt);
                  return <View key={date} style={{ flex: 1, gap: 6, alignItems: 'center', paddingVertical: 6, borderBottomWidth: 2, borderColor: date === now.date ? colors.text : colors.borderStrong }}>
                    <Muted size={12}>{['S','T','Q','Q','S','S','D'][i]}</Muted>
                    {trained ? <Icon name="checkmark" size={18} color={colors.ok} /> : <Txt size={14} num>{date.slice(-2)}</Txt>}
                  </View>;
                })}
              </Row>
              <Txt size={13} num>{trainBlock?.status === 'feito' ? 'Concluído · ' : ''}{doneWeek} de {plannedWeek} na semana</Txt>
              <Bar value={doneWeek / Math.max(1, plannedWeek)} height={4} />
            </View>
          </Card>
        )}
        {settings.modules.dieta && (
          <Card featured style={{ marginTop: 12 }} onPress={() => router.push('/dieta')}>
            <Energy kcal={eaten.kcal} goal={g.kcal} />
            <Row style={{ gap: 12, marginTop: 8 }}>
              {([['P', eaten.proteinG / g.proteinG], ['C', eaten.carbsG / g.carbsG], ['G', eaten.fatG / g.fatG]] as const).map(([l, v]) => (
                <Row key={l} style={{ flex: 1, gap: 5 }}><Muted size={12}>{l}</Muted><View style={{ flex: 1 }}><Bar value={v} color={colors.textMuted} height={4} /></View></Row>
              ))}
            </Row>
          </Card>
        )}
        {settings.modules.estudos && (
          <Pressable accessibilityRole="button" onPress={() => router.push('/estudos')}>
            <Row style={{ gap: 10, paddingVertical: 16 }}>
              <Icon name="book-outline" /><Txt style={{ flex: 1 }}>Estudos na semana</Txt>
              <Txt weight="semibold" num>{fmtInt(studyMin)} min</Txt><Icon name="chevron-forward" size={15} />
            </Row>
          </Pressable>
        )}
        <Row style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 4 }}>
          {settings.modules.agenda ? <Shortcut icon="calendar-number-outline" label="Agenda" to="/agenda" /> : null}
          {settings.modules.sono ? <Shortcut icon="moon-outline" label="Sono" to="/sono" /> : null}
          <Shortcut icon="trending-up-outline" label="Progresso" to="/progresso" />
          <Shortcut icon="phone-portrait-outline" label="Widget" to="/widget" />
        </Row>

        </>} detail={<>
        <Row style={{ marginBottom: 14 }}><Txt size={20} weight="bold" style={{ flex: 1 }}>Linha do tempo</Txt></Row>
        <Card>
          {remaining.length > 0 && <Muted num size={13}>{remaining.length} {remaining.length === 1 ? 'atividade pendente' : 'atividades pendentes'} · {remaining.reduce((total,b) => total + b.durationMin, 0)} min no plano</Muted>}
          {blocks.length === 0 ? <Muted>Sem atividades agendadas. Adicione uma tarefa em Planejamento.</Muted> : blocks.map((b) => {
            const isNow = cur?.id === b.id && nb.state === 'agora';
            return (
              <Pressable key={b.id} onPress={() => openBlock(b)} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 9, gap: 14 }}>
                <Muted num style={{ width: 48 }}>{hm(b.start)}</Muted>
                <View style={{ flex: 1, gap: 4 }}>
                  <Txt weight="medium">{b.title}</Txt>
                  <Txt size={13} color={isNow ? colors.text : colors.textMuted}>
                    {b.status === 'feito' ? 'Concluído' : b.status === 'pulado' ? 'Ignorado' : b.status === 'em_andamento' ? 'Em andamento' : isNow ? 'Agora' : b.start + b.durationMin <= now.min ? 'Atrasado' : cur?.id === b.id ? 'Próximo' : b.fixed ? 'Fixo' : 'Planejado'} · {b.durationMin} min
                  </Txt>
                </View>
                {b.fixed ? <Icon name="lock-closed" size={14} color={colors.textDim} /> : null}
              </Pressable>
            );
          })}
          <Gap h={10} />
          {blocks.length > 0 && <Button title="Replanejar o que sobrou" variant="outline" small onPress={() => router.push('/replan')} disabled={!blocks.some((b) => b.status === 'pendente' && !b.fixed)} />}
          {pendingLeft ? <Muted size={12} center style={{ marginTop: 8 }}>Há blocos atrasados.</Muted> : null}
        </Card>
        </>} />
      </View>
      <Gap h={24} />
    </Screen>
  );
}
