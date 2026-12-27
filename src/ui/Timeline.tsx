import React from 'react';
import { Pressable, View } from 'react-native';
import type { Block } from '@/engines/types';
import { hm } from '@/state/time';
import { Icon, Muted, Txt, type IconName } from './components';
import { colors } from './theme';

const ICON: Record<string, IconName> = { treino: 'barbell-outline', refeicao: 'restaurant-outline', estudo: 'book-outline', revisao: 'albums-outline', sono: 'moon-outline', evento: 'calendar-outline' };

/** O dia em lista: hora, o que é e quanto dura. Azul só no que está acontecendo. */
export function Timeline({ blocks, nowMin, currentId, isNow, onOpen }: {
  blocks: Block[]; nowMin: number; currentId?: string; isNow: boolean; onOpen: (b: Block) => void;
}) {
  return <View>{blocks.map((b, i) => {
    const current = currentId === b.id && isNow;
    const done = b.status === 'feito';
    const over = done || b.status === 'pulado';
    const status = done ? 'Concluído' : b.status === 'pulado' ? 'Pulado' : b.status === 'em_andamento' ? 'Em andamento'
      : current ? 'Agora' : b.start + b.durationMin <= nowMin ? 'Passou do horário' : currentId === b.id ? 'Próximo' : b.fixed ? 'Horário fixo' : null;
    return (
      <Pressable key={b.id} onPress={() => onOpen(b)} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 62, borderBottomWidth: i < blocks.length - 1 ? 1 : 0, borderColor: colors.border, opacity: pressed ? 0.7 : 1 })}>
        <Txt size={14} weight="semibold" num color={current ? colors.accentSoft : colors.textMuted} style={{ width: 42 }}>{hm(b.start)}</Txt>
        <View style={{ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: current ? colors.accent : colors.surface }}>
          <Icon name={done ? 'checkmark' : ICON[b.kind] ?? 'time-outline'} size={20} color={current ? colors.onPrimary : over ? colors.textMuted : colors.text} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt weight="semibold" color={over ? colors.textMuted : colors.text}>{b.title.replace(' — ', ' · ')}</Txt>
          <Muted size={13} num>{status ? <Txt size={13} color={current ? colors.accentSoft : colors.textMuted}>{status} · </Txt> : null}{b.durationMin} min</Muted>
        </View>
      </Pressable>
    );
  })}</View>;
}
