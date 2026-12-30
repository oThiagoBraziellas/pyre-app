import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { addDays, fullDate, WEEK_SHORT, weekdayOf, weekOf } from '@/state/time';
import { Icon, IconButton, Muted, picked, Row, Txt } from './components';
import { colors, radius } from './theme';

/** Mês inteiro: ícone = treinou ou correu, contorno = hoje, ponto = planejado. A última coluna marca quando a semana bate a meta. */
export function MonthGrid({ today, kind, planned, selected, onSelect, goal }: {
  today: string; kind: (d: string) => 'forca' | 'corrida' | null; /** 0 = só escolher um dia, sem meta nem totais */ goal: number; planned: (d: string) => boolean; selected?: string; onSelect?: (d: string) => void;
}) {
  const [month, setMonth] = useState(today.slice(0, 7));
  const first = `${month}-01`;
  const start = weekOf(first)[0];
  const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i)).filter((d, i) => i < 35 || d.slice(0, 7) === month || cellsNeedSixth(start, month));
  const label = fullDate(first).replace(/^\d+ de /, '');
  return (
    <View>
      <Row style={{ marginBottom: 6 }}>
        <Txt size={17} weight="semibold" style={{ flex: 1 }}>{label[0].toUpperCase() + label.slice(1)}{month.slice(0, 4) === today.slice(0, 4) ? '' : ` ${month.slice(0, 4)}`}</Txt>
        <IconButton name="chevron-back" label="Mês anterior" onPress={() => setMonth(addDays(first, -1).slice(0, 7))} />
        <IconButton name="chevron-forward" label="Próximo mês" onPress={() => setMonth(addDays(first, 32).slice(0, 7))} />
      </Row>
      <Row><Row style={{ flex: 7 }}>{cells.slice(0, 7).map((d) => <Txt key={d} size={12} center color={colors.textDim} style={{ flex: 1 }}>{WEEK_SHORT[weekdayOf(d)][0]}</Txt>)}</Row>
        {goal ? <View style={{ flex: 1, alignItems: 'center' }}><Icon name="flame" size={16} color={colors.accent} /></View> : null}</Row>
      {Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7)).map((row) => {
        const hit = goal > 0 && row.filter(kind).length >= goal;
        return <Row key={row[0]}><Row style={{ flex: 7 }}>{row.map((d) => {
          const on = kind(d);
          const plan = !on && d >= today && planned(d);
          return (
            <Pressable key={d} disabled={!onSelect} onPress={() => onSelect?.(d)} accessibilityRole="button" {...picked(d === selected)}
              accessibilityLabel={`${fullDate(d)}${on ? on === 'forca' ? ', treinou' : ', correu' : plan ? ', treino planejado' : ''}`}
              style={{ flex: 1, height: 46, alignItems: 'center', justifyContent: 'center', opacity: d.slice(0, 7) === month ? 1 : 0.35 }}>
              <View style={{ width: '88%', maxWidth: 40, aspectRatio: 1, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: on === 'forca' ? colors.accent : on ? colors.text : 'transparent',
                borderWidth: d === selected || d === today ? 2 : 1, borderColor: d === selected ? colors.text : d === today ? colors.accent : colors.border }}>
                {on ? <Icon name={on === 'forca' ? 'barbell' : 'walk'} size={18} color={on === 'forca' ? colors.onPrimary : colors.onLight} /> : <Txt size={14} weight="medium" num>{Number(d.slice(8))}</Txt>}
                {plan ? <View style={{ position: 'absolute', bottom: 4, width: 5, height: 5, borderRadius: 3, backgroundColor: colors.accent }} /> : null}
              </View>
            </Pressable>
          );
        })}</Row>
          {goal ? <View style={{ flex: 1, height: 46, alignItems: 'center', justifyContent: 'center' }} accessible accessibilityRole="image" accessibilityLabel={hit ? 'Meta da semana batida' : 'Meta da semana em aberto'}>
            <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: hit ? colors.accent : colors.surface3 }}>{hit ? <Icon name="checkmark" size={16} color={colors.onPrimary} /> : null}</View>
          </View> : null}</Row>;
      })}
      {goal ? <Row style={{ marginTop: 12, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.borderStrong, paddingVertical: 8, paddingHorizontal: 14, gap: 8 }}>
        {([['forca', 'Força', 'barbell', colors.accent, colors.onPrimary], ['corrida', 'Corrida', 'walk', colors.text, colors.onLight]] as const).map(([k, label, icon, bg, fg]) => <Row key={k} style={{ flex: 1, gap: 8 }}>
          <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={15} color={fg} /></View>
          <Muted size={14} style={{ flex: 1 }}>{label}</Muted><Txt weight="bold" num>{cells.filter((d) => d.slice(0, 7) === month && kind(d) === k).length}</Txt>
        </Row>)}
      </Row> : null}
    </View>
  );
}
const cellsNeedSixth = (start: string, month: string) => addDays(start, 35).slice(0, 7) === month;
