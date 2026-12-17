import React from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { fmtInt } from '@/state/time';
import { Muted, Row, Txt } from './components';
import { colors } from './theme';

export function Energy({ kcal, goal }: { kcal: number; goal: number }) {
  const ratio = goal > 0 ? kcal / goal : 0;
  const length = 2 * Math.PI * 35;
  return (
    <Row style={{ gap: 10 }}>
      <View style={{ flex: 1 }}>
        <Muted size={13}>Alimentação · hoje</Muted>
        <Txt size={30} weight="bold" num>{fmtInt(kcal)}<Muted size={15}> / {fmtInt(goal)} kcal</Muted></Txt>
        <Muted size={13} num>{kcal <= goal ? `Restam ${fmtInt(goal - kcal)} kcal` : `${fmtInt(kcal - goal)} kcal acima`}</Muted>
      </View>
      <View style={{ width: 84, height: 84, justifyContent: 'center', alignItems: 'center' }}>
        <Svg width={84} height={84} style={{ position: 'absolute' }}>
          {[1, Math.min(1, ratio)].map((value, i) => value > 0 ? (
            <Circle key={i} cx={42} cy={42} r={35} fill="none" stroke={i ? colors.accent : colors.track}
              strokeWidth={7} strokeDasharray={[length * 0.75 * value, length]} transform="rotate(135 42 42)" />
          ) : null)}
        </Svg>
        <Txt weight="semibold" num>{Math.round(ratio * 100)}%</Txt>
      </View>
    </Row>
  );
}
