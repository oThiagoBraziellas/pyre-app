import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { daily } from '@/engines/daily';
import type { Block } from '@/engines/types';
import { Bar, Icon, Muted, Row, Txt } from '../components';
import { Reveal } from '../motion';

export function DayScore({ blocks, sleep, goal }: { blocks: Block[]; sleep?: number; goal: number }) {
  const [open, setOpen] = useState(false);
  const { score, factors } = daily(blocks, sleep, goal);
  if (score === null) return <Muted>Sem registros para calcular o progresso de hoje.</Muted>;
  return <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={{ gap: 10, paddingVertical: 18 }}>
    <Row style={{ gap: 8 }}>
      <Txt size={17} weight="semibold" style={{ flex: 1 }}>Progresso de hoje</Txt>
      <Txt size={24} weight="semibold" num>{score}%</Txt><Icon name={open ? 'chevron-up' : 'chevron-down'} size={16} />
    </Row>
    <Bar value={score / 100} height={6} />
    {open && <Reveal><View style={{ gap: 4 }}>
      {factors.map(f => <Muted key={f.label}>{f.label}</Muted>)}
      <Muted size={13}>Média das metas disponíveis, até 100% cada. A prontidão física é calculada à parte.</Muted>
    </View></Reveal>}
  </Pressable>;
}
