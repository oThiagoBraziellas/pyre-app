import React from 'react';
import { Pressable, View } from 'react-native';
import { longDate, WEEK_SHORT, weekdayOf } from '@/state/time';
import { Icon, picked, Row, Txt } from './components';
import { colors, radius } from './theme';

// Semana do app inteiro: branco = dia escolhido, azul = hoje, ponto = planejado, check = feito.
export function WeekStrip({ days, today, selected, onSelect, planned, done }: {
  days: string[]; today: string; selected?: string; onSelect?: (d: string) => void;
  planned?: (d: string) => boolean; done?: (d: string) => boolean;
}) {
  return (
    <Row style={{ gap: 4 }}>
      {days.map((d) => {
        const on = d === selected;
        const fg = on ? colors.onLight : d === today ? colors.accentSoft : colors.text;
        return (
          <Pressable key={d} accessibilityLabel={[longDate(d), d===today && 'hoje', done?.(d) ? 'concluído' : planned?.(d) && 'planejado'].filter(Boolean).join(', ')} disabled={!onSelect} onPress={() => onSelect?.(d)} accessibilityRole={onSelect ? 'button' : undefined} {...(onSelect && picked(on))}
            style={{ flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: radius.md, backgroundColor: on ? colors.text : 'transparent' }}>
            <Txt size={12} color={on ? colors.onLight : colors.textMuted}>{WEEK_SHORT[weekdayOf(d)]}</Txt>
            <Txt size={16} weight="bold" num color={fg}>{Number(d.slice(8))}</Txt>
            <View style={{ height: 14, justifyContent: 'center' }}>
              {done?.(d) ? <Icon name="checkmark" size={13} color={fg} />
                : planned?.(d) ? <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: on ? colors.onLight : colors.textDim }} /> : null}
            </View>
          </Pressable>
        );
      })}
    </Row>
  );
}
