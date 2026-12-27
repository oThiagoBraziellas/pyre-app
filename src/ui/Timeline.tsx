import React from 'react';
import { Pressable, View } from 'react-native';
import type { Block } from '@/engines/types';
import { hm } from '@/state/time';
import { Icon, Muted, Txt } from './components';
import { colors } from './theme';

// A linha do tempo é a assinatura do PYRE: um trilho só, e o azul marca o agora.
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
      <Pressable key={b.id} onPress={() => onOpen(b)} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', opacity: pressed ? 0.7 : 1 })}>
        <Txt size={14} num color={current ? colors.accentSoft : colors.textMuted} style={{ width: 48, paddingTop: 1 }}>{hm(b.start)}</Txt>
        <View style={{ width: 20, alignItems: 'center' }}>
          {i < blocks.length - 1 && <View style={{ position: 'absolute', top: 11, bottom: -11, width: 1, backgroundColor: colors.borderStrong }} />}
          <View style={{ width: 17, height: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
            {done ? <Icon name="checkmark" size={15} color={colors.textMuted} />
              : <View style={{ width: 9, height: 9, borderRadius: 5, borderWidth: current ? 0 : 1.5, borderColor: colors.textDim, backgroundColor: current ? colors.accent : 'transparent' }} />}
          </View>
        </View>
        <View style={{ flex: 1, paddingLeft: 12, paddingBottom: 24 }}>
          <Txt weight={current ? 'semibold' : 'medium'} color={over ? colors.textMuted : colors.text}>{b.title.replace(' — ', ' · ')}</Txt>
          <Muted size={13} num>{status ? <Txt size={13} color={current ? colors.accentSoft : colors.textMuted}>{status} · </Txt> : null}{b.durationMin} min</Muted>
        </View>
      </Pressable>
    );
  })}</View>;
}
