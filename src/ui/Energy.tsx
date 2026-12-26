import React from 'react';
import { View } from 'react-native';
import { fmtInt } from '@/state/time';
import { Bar, Muted, Txt } from './components';

export function Energy({ kcal, goal }: { kcal: number; goal: number }) {
  return (
    <View style={{ gap: 10 }}>
      <Txt size={40} weight="bold" num>~{fmtInt(kcal)}<Muted size={15}>  de {fmtInt(goal)} kcal</Muted></Txt>
      <Bar value={goal > 0 ? kcal / goal : 0} />
      <Muted size={13} num>{kcal <= goal ? `Restam ${fmtInt(goal - kcal)} kcal` : `${fmtInt(kcal - goal)} kcal além da referência`}</Muted>
    </View>
  );
}
