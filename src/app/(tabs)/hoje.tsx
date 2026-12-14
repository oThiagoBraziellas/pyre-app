import React from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { nowBlock } from '@/engines';
import { consumedOn } from '@/state/plan';
import { useList, useStore } from '@/state/store';
import { fmtInt, greeting, hm, longDate, weekOf } from '@/state/time';
import { Bar, Button, Card, Gap, Icon, IconButton, IconName, LogoP, Muted, Row, Screen, Txt } from '@/ui/components';
import { openBlock, setBlockStatus, useDayPlan, useNow, useSleepState } from '@/ui/hooks';
import { colors, radius } from '@/ui/theme';

const Shortcut = ({ icon, label, to }: { icon: IconName; label: string; to: string }) => (
  <Pressable accessibilityRole="button" onPress={() => router.push(to as never)} style={{ flex: 1, alignItems: 'center', gap: 6, paddingVertical: 12, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border }}>
    <Icon name={icon} size={20} color={colors.textMuted} />
    <Txt size={12} color={colors.textMuted}>{label}</Txt>
  </Pressable>
);

export default function Hoje() {
  const now = useNow();
  const profile = useStore((s) => s.data.profile.me);
  const settings = useStore((s) => s.data.settings.main);
  const plan = useDayPlan(now.date);
  const sleep = useSleepState();
  const sessions = useList('sessions');
  const studies = useList('study_sessions');
  useStore((s) => s.data.meals);

  if (!profile || !settings) {
    return <Screen><Gap h={40} /><Txt>Perfil não encontrado.</Txt><Gap /><Button title="Configurar" onPress={() => router.replace('/onboarding')} /></Screen>;
  }

  const week = weekOf(now.date);
  const doneWeek = sessions.filter((x) => x.endedAt && week.includes(x.date)).length;
  const plannedWeek = profile.trainingDays.length;
  const studyMin = studies.filter((x) => week.includes(x.date)).reduce((a, x) => a + x.minutes, 0);
  const blocks = plan?.blocks ?? [];
  const nb = nowBlock(blocks, now.min);
  const cur = nb.block;
  const eaten = consumedOn(now.date);
  const g = settings.goals;
  const trainBlock = blocks.find((b) => b.kind === 'treino');
  const pendingLeft = blocks.some((b) => b.status === 'pendente' && !b.fixed && b.start + b.durationMin <= now.min);

  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: 20 }}>
        <Row style={{ paddingTop: 12, gap: 12 }}>
          <LogoP size={30} color={colors.accent} />
          <View style={{ flex: 1 }}>
            <Txt size={24} weight="bold">{greeting(now.min)}, {profile.name.split(' ')[0]}</Txt>
            <Muted size={15}>{longDate(now.date)}</Muted>
          </View>
          <IconButton name="search-outline" label="Busca global" onPress={() => router.push('/busca')} />
        </Row>
      </View>
      <View style={{ borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border, backgroundColor: colors.surface2, paddingHorizontal: 20, paddingVertical: 12, marginTop: 14 }}>
        <Muted num>{doneWeek}/{plannedWeek} treinos na semana · {fmtInt(studyMin)} min estudo</Muted>
      </View>
      <View style={{ paddingHorizontal: 20, paddingTop: 16 }}>
        {settings.modules.sono && sleep && sleep.readiness.level !== 'normal' ? (
          <Card accent style={{ paddingLeft: 22, marginBottom: 14 }} onPress={() => router.push('/treino')}>
            <Row style={{ gap: 10 }}>
              <Txt style={{ flex: 1 }} num>{sleep.readiness.message}</Txt>
              <Txt weight="semibold" color={colors.accent}>Ver ajuste ›</Txt>
            </Row>
          </Card>
        ) : null}

        {/* Bloco Agora: responde "o que eu faço agora?" */}
        {cur ? (
          <Card highlight>
            <View style={{ alignSelf: 'flex-start', backgroundColor: colors.accent, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 }}>
              <Txt size={13} weight="bold" num>{nb.state === 'agora' ? 'AGORA' : `EM ${nb.startsInMin} MIN`} · {hm(cur.start)} – {hm(cur.start + cur.durationMin)}</Txt>
            </View>
            <Txt size={22} weight="bold" style={{ marginTop: 12 }}>{cur.title}</Txt>
            {cur.subtitle ? <Muted size={15} num>{cur.subtitle}</Muted> : null}
            <Row style={{ gap: 12, marginTop: 16 }}>
              <Button title="Iniciar" variant="accent" flex small onPress={() => { setBlockStatus(now.date, cur.id, 'em_andamento', `${cur.title} iniciado.`); openBlock(cur); }} />
              <Button title="Concluir" flex small onPress={() => setBlockStatus(now.date, cur.id, 'feito', `${cur.title} concluído.`)} />
            </Row>
          </Card>
        ) : (
          <Card><Txt size={18} weight="semibold">Nada agendado agora.</Txt><Muted>{blocks.some((b) => b.status === 'pendente' && b.start > now.min) ? 'Próximo bloco na linha do tempo abaixo.' : 'Dia concluído.'}</Muted></Card>
        )}

        <Row style={{ gap: 12, marginTop: 14, alignItems: 'stretch' }}>
          {settings.modules.treino ? (
            <Card style={{ flex: 1 }} onPress={() => router.push('/treino')}>
              <Muted size={14}>Treino de hoje</Muted>
              <Txt weight="semibold" style={{ marginTop: 4 }}>{trainBlock ? `${trainBlock.title.split(' —')[0]} · ${trainBlock.status === 'feito' ? 'Feito' : 'Pendente'}` : 'Descanso'}</Txt>
            </Card>
          ) : null}
          {settings.modules.dieta ? (
            <Card style={{ flex: 1 }} onPress={() => router.push('/dieta')}>
              <Muted size={14}>Dieta</Muted>
              <Txt weight="semibold" num style={{ marginTop: 4 }}>{fmtInt(eaten.kcal)} / {fmtInt(g.kcal)} kcal</Txt>
              <Gap h={8} /><Bar value={eaten.kcal / g.kcal} />
              <Row style={{ gap: 6, marginTop: 8 }}>
                {([['P', eaten.proteinG / g.proteinG], ['C', eaten.carbsG / g.carbsG], ['G', eaten.fatG / g.fatG]] as const).map(([l, v]) => (
                  <Row key={l} style={{ flex: 1, gap: 4 }}><Muted size={11}>{l}</Muted><View style={{ flex: 1 }}><Bar value={v} color={colors.textMuted} height={4} /></View></Row>
                ))}
              </Row>
            </Card>
          ) : null}
        </Row>

        <Row style={{ gap: 8, marginTop: 14 }}>
          {settings.modules.agenda ? <Shortcut icon="calendar-number-outline" label="Agenda" to="/agenda" /> : null}
          {settings.modules.sono ? <Shortcut icon="moon-outline" label="Sono" to="/sono" /> : null}
          <Shortcut icon="trending-up-outline" label="Progresso" to="/progresso" />
          <Shortcut icon="phone-portrait-outline" label="Widget" to="/widget" />
        </Row>

        <Row style={{ marginTop: 22, marginBottom: 10 }}><Txt size={20} weight="bold" style={{ flex: 1 }}>Linha do Tempo</Txt></Row>
        <Card>
          {blocks.length === 0 ? <Muted>Sem blocos hoje.</Muted> : blocks.map((b) => {
            const isNow = cur?.id === b.id && nb.state === 'agora';
            return (
              <Pressable key={b.id} onPress={() => openBlock(b)} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 9, gap: 14 }}>
                <Muted num style={{ width: 48 }}>{hm(b.start)}</Muted>
                <Txt style={{ flex: 1 }} color={b.status === 'pulado' ? colors.textDim : colors.text} numberOfLines={1}>
                  {b.title.split(' —')[0]}{b.subtitle && b.kind !== 'treino' ? ` · ${b.subtitle}` : ''}
                  {b.status === 'feito' ? <Txt color={colors.ok}> · Feito ✓</Txt> : isNow ? <Txt color={colors.accent}> · Agora</Txt> : null}
                </Txt>
                {b.fixed ? <Icon name="lock-closed" size={14} color={colors.textDim} /> : null}
              </Pressable>
            );
          })}
          <Gap h={10} />
          <Button title="Replanejar o que sobrou" variant="outline" small onPress={() => router.push('/replan')} disabled={!blocks.some((b) => b.status === 'pendente' && !b.fixed)} />
          {pendingLeft ? <Muted size={12} center style={{ marginTop: 8 }}>Há blocos atrasados.</Muted> : null}
        </Card>
      </View>
      <Gap h={24} />
    </Screen>
  );
}
