import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { addDays, fullDate, WEEK_SHORT, weekdayOf, weekOf } from '@/state/time';
import { IconButton, Row, Txt } from './components';
import { colors, radius } from './theme';

/** Mês inteiro: cheio = treinou, contorno = hoje, ponto = planejado. */
export function MonthGrid({ today, done, planned, selected, onSelect }: {
  today: string; done: (d: string) => boolean; planned: (d: string) => boolean; selected?: string; onSelect?: (d: string) => void;
}) {
  const [month, setMonth] = useState(today.slice(0, 7));
  const first = `${month}-01`;
  const start = weekOf(first)[0];
  const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i)).filter((d, i) => i < 35 || d.slice(0, 7) === month || cellsNeedSixth(start, month));
  const label = fullDate(first).replace(/^\d+ de /, '');
  return (
    <View>
      <Row style={{ marginBottom: 6 }}>
        <Txt size={18} weight="semibold" style={{ flex: 1 }}>{label[0].toUpperCase() + label.slice(1)}{month.slice(0, 4) === today.slice(0, 4) ? '' : ` ${month.slice(0, 4)}`}</Txt>
        <IconButton name="chevron-back" label="Mês anterior" onPress={() => setMonth(addDays(first, -1).slice(0, 7))} />
        <IconButton name="chevron-forward" label="Próximo mês" onPress={() => setMonth(addDays(first, 32).slice(0, 7))} />
      </Row>
      <Row>{cells.slice(0, 7).map((d) => <Txt key={d} size={12} center color={colors.textDim} style={{ flex: 1 }}>{WEEK_SHORT[weekdayOf(d)][0]}</Txt>)}</Row>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {cells.map((d) => {
          const on = done(d);
          const plan = !on && d >= today && planned(d);
          return (
            <Pressable key={d} disabled={!onSelect} onPress={() => onSelect?.(d)} accessibilityRole="button" aria-selected={d === selected}
              accessibilityLabel={`${fullDate(d)}${on ? ', treinou' : plan ? ', treino planejado' : ''}`}
              style={{ width: `${100 / 7}%`, height: 46, alignItems: 'center', justifyContent: 'center', opacity: d.slice(0, 7) === month ? 1 : 0.35 }}>
              <View style={{ width: 38, height: 38, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.accent : 'transparent',
                borderWidth: d === selected || d === today ? 1.5 : 0, borderColor: d === selected ? colors.text : colors.accent }}>
                <Txt size={15} weight={on ? 'semibold' : 'regular'} num color={on ? colors.onPrimary : colors.text}>{Number(d.slice(8))}</Txt>
                {plan ? <View style={{ position: 'absolute', bottom: 4, width: 4, height: 4, borderRadius: 2, backgroundColor: colors.textMuted }} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
const cellsNeedSixth = (start: string, month: string) => addDays(start, 35).slice(0, 7) === month;
