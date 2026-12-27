import React, { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { acceptContext, contextAt, laterSlot, postpone } from '@/state/contextDay';
import { useStore } from '@/state/store';
import { hm, longDate, addDays } from '@/state/time';
import { Button, Gap, ListItem, Muted, Press, Row, Sheet, Txt } from './components';
import { useDayPlan, useNow } from './hooks';
import { colors, radius } from './theme';

type Area = 'treino' | 'dieta' | 'sono' | 'estudos' | 'rotina';
const KIND: Partial<Record<Area, string[]>> = { treino: ['treino'], dieta: ['refeicao'], estudos: ['estudo', 'revisao'] };
const NAME: Record<string, string> = { treino: 'treino', refeicao: 'refeição', estudo: 'estudo', revisao: 'revisão' };

/** A mesma sugestão do dia em todas as telas. Em Hoje só aparece quando há algo a decidir. */
export function ContextDay({ area = 'rotina' }: { area?: Area }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const now = useNow();
  useDayPlan(now.date);
  const data = useStore((s) => s.data);
  const live = useMemo(() => contextAt(data, new Date()), [data, now.min, now.date]);
  if (!live) return null;
  const { changes, warnings, left, used, summary, settings } = live;
  const count = changes.length;
  if (area === 'rotina' ? !count && !warnings.length && !left.length : !summary[area]) return null;
  const main = changes.find((c) => KIND[area]?.includes(c.after.kind)) ?? changes.find((c) => c.after.kind === 'treino') ?? changes[0];
  const title = main ? main.before.start !== main.after.start ? `Sugestão de ${NAME[main.after.kind] ?? 'horário'} às ${hm(main.after.start)}` : `Sugestão de ${NAME[main.after.kind] ?? 'bloco'} com ${main.after.durationMin} min`
    : left.length ? `${left[0].title.replace(/^Treino \w · /, '').replace(' — ', ' · ')} não cabe hoje` : warnings.length ? 'Confira o plano de hoje' : 'Plano de hoje';
  const note = main ? main.why : left[0]?.why ?? warnings[0] ?? (area === 'rotina' ? '' : summary[area]);
  const run = async (f: () => Promise<boolean>) => { setBusy(true); const ok = await f(); setBusy(false); if (ok) setOpen(false); };
  const trainMoved = changes.some((c) => c.after.kind === 'treino' && c.before.start !== c.after.start);
  const lateReminder = trainMoved && settings.reminders?.treino;
  // Encurtar não é a única saída: dá para levar o treino inteiro para outro dia.
  const whole = changes.find((c) => c.after.kind === 'treino' && c.after.durationMin < c.before.durationMin);
  const later = (id: string, label: (when: string) => string, none?: string) => {
    const to = laterSlot(live.date, id);
    if (!to) return none ? <Muted size={13}>{none}</Muted> : null;
    const when = `${to.day === addDays(live.date, 1) ? 'amanhã' : longDate(to.day).split(',')[0].toLowerCase()} às ${hm(to.block.start)}`;
    return <Button title={label(when)} variant="outline" small style={{ marginTop: 8, alignSelf: 'flex-start' }} disabled={busy} onPress={() => void run(() => postpone(live.date, id, `Levado para ${when}.`))} />;
  };
  const sheet = <Sheet visible={open} onClose={() => setOpen(false)}>
    <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ paddingBottom: 8 }}>
      <Txt weight="semibold" size={22} accessibilityRole="header">{count ? 'Ajuste sugerido para hoje' : 'Plano de hoje'}</Txt>
      {warnings.map((w) => <Muted key={w} style={{ marginTop: 12 }}>{w}</Muted>)}
      {changes.map(({ before, after, why }) => <View key={before.id} accessible style={{ paddingVertical: 14, gap: 4, borderBottomWidth: 1, borderColor: colors.border }}>
        <Txt weight="semibold">{after.title.replace(' — ', ' · ')}</Txt>
        <Row style={{ gap: 8, flexWrap: 'wrap' }}>
          <Txt num color={colors.textMuted} accessibilityLabel={`Antes: ${hm(before.start)}, ${before.durationMin} minutos`}>{hm(before.start)} · {before.durationMin} min</Txt>
          <Txt color={colors.textMuted} aria-hidden>→</Txt>
          <Txt num weight="semibold" color={colors.accentSoft} accessibilityLabel={`Depois: ${hm(after.start)}, ${after.durationMin} minutos`}>{hm(after.start)} · {after.durationMin} min</Txt>
        </Row>
        <Muted size={14}>{why}</Muted>
      </View>)}
      {whole ? later(whole.before.id, (when) => `Levar completo para ${when}`) : null}
      {left.length ? <><Txt weight="semibold" style={{ marginTop: 18 }}>Ficou de fora</Txt>
        {left.map((b) => <View key={b.id} style={{ paddingVertical: 12, gap: 8, borderBottomWidth: 1, borderColor: colors.border }}>
          <View><Txt weight="medium">{b.title.replace(' — ', ' · ')}</Txt><Muted size={14}>{b.why} O horário original continua no plano.</Muted></View>
          {later(b.id, (when) => `Levar para ${when}`, 'Também não há lugar nos próximos 3 dias. Libere um horário na agenda.')}
        </View>)}</> : null}
      {used.length ? <><Txt weight="semibold" style={{ marginTop: 18 }}>O que foi usado</Txt>{used.map((u) => <Muted key={u} size={14} num style={{ marginTop: 4 }}>{u}</Muted>)}</> : null}
      {lateReminder ? <Muted size={14} style={{ marginTop: 14 }}>O lembrete de treino continua às {hm((settings.training.start - 30 + 1440) % 1440)}, no horário da sua rotina.</Muted> : null}
      <Gap h={10} />
      <ListItem title="Como o plano foi ajustado" subtitle="Corrigir registros ou desligar sugestões" onPress={() => { setOpen(false); router.push('/cerebro'); }} />
    </ScrollView>
    <Gap h={14} />
    {count ? <Button title="Aplicar só hoje" loading={busy} onPress={() => void run(() => acceptContext(live))} /> : null}
    <Button style={{ marginTop: 10 }} title={count ? 'Manter como está' : 'Fechar'} variant={count ? 'outline' : 'light'} disabled={busy} onPress={() => setOpen(false)} />
  </Sheet>;
  const quiet = !count && !left.length && !warnings.length;
  // Em Estudos a tela já mostra tempo, cartões e horário.
  if (quiet && area === 'estudos') return null;
  if (quiet) return <><Press accessibilityRole="button" accessibilityLabel={`${note} Ver plano de hoje`} onPress={() => setOpen(true)} style={{ minHeight: 44, justifyContent: 'center', marginBottom: 10 }}><Muted size={14} num>{note}</Muted></Press>{sheet}</>;
  return <>
    <Row style={{ gap: 12, marginBottom: 14, borderRadius: radius.lg, padding: 14, borderWidth: 1, borderColor: count ? colors.accent : colors.borderStrong }}>
      <View style={{ flex: 1, gap: 3 }}><Txt weight="semibold" num>{title}</Txt><Muted size={13} numberOfLines={3}>{note}</Muted></View>
      <Button title={count ? 'Ver ajuste' : left.length ? 'Ver opções' : 'Ver'} variant="outline" small onPress={() => setOpen(true)} />
    </Row>{sheet}
  </>;
}
