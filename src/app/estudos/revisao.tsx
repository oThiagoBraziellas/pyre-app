import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { goBack } from '@/ui/nav';
import { isDue, previewIntervals, reviewCard } from '@/engines';
import type { Sm2Grade } from '@/engines/types';
import { useStore } from '@/state/store';
import { todayISO } from '@/state/time';
import { Button, Card, Gap, Icon, LogoP, Muted, ProgressTop, Row, Screen, Txt } from '@/ui/components';
import { setBlockStatus } from '@/ui/hooks';
import { colors, radius } from '@/ui/theme';

const GRADES: [Sm2Grade, string][] = [[0, 'Errei'], [1, 'Difícil'], [2, 'Bom'], [3, 'Fácil']];

export default function Revisao() {
  const cardsMap = useStore((s) => s.data.cards);
  const put = useStore((s) => s.put);
  const queue = useMemo(() => Object.values(cardsMap).filter((c) => isDue(c.sm2, Date.now())).map((c) => c.id), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const card = cardsMap[queue[i]];
  const finished = queue.length > 0 && i >= queue.length;
  useEffect(() => {
    if (!finished) return;
    const p = useStore.getState().data.blocks[todayISO()];
    if (p?.blocks.some((b) => b.id === 'study-review' && b.status !== 'feito')) setBlockStatus(todayISO(), 'study-review', 'feito', 'Revisão concluída.');
  }, [finished]);

  if (!queue.length || i >= queue.length || !card) {
    return (
      <Screen footer={<Button title="Voltar" onPress={() => goBack('/estudos')} />}>
        <Gap h={80} />
        <View style={{ alignItems: 'center' }}><LogoP size={36} /></View>
        <Txt size={26} weight="bold" center style={{ marginTop: 20 }}>{queue.length ? 'Revisão concluída' : 'Nada para revisar agora'}</Txt>
        <Muted center num>{queue.length ? `${queue.length} cartões revisados.` : 'Os próximos cartões aparecem na data certa.'}</Muted>
      </Screen>
    );
  }
  const labels = previewIntervals(card.sm2, Date.now());
  const grade = (g: Sm2Grade) => {
    put('cards', { ...card, sm2: reviewCard(card.sm2, g, Date.now()) });
    setShown(false); setI(i + 1);
  };

  return (
    <Screen scroll={false} footer={
      shown ? (
        <View>
          <Muted style={{ marginBottom: 10 }}>Como foi sua resposta?</Muted>
          <Row style={{ gap: 8 }}>
            {GRADES.map(([g, l]) => (
              <Pressable key={g} onPress={() => grade(g)} accessibilityRole="button" accessibilityLabel={`${l}, próximo em ${labels[g]}`}
                style={{ flex: 1, height: 48, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: g === 2 ? colors.accent : colors.surface3, borderWidth: 1, borderColor: g === 2 ? colors.accent : colors.border }}>
                <Txt size={13} weight="semibold" num>{l} · {labels[g]}</Txt>
              </Pressable>
            ))}
          </Row>
        </View>
      ) : <Button title="Mostrar resposta" onPress={() => setShown(true)} />
    }>
      <Gap h={6} /><ProgressTop value={i / queue.length} />
      <Row style={{ paddingVertical: 14, gap: 12 }}>
        <Pressable onPress={() => goBack('/estudos')} accessibilityLabel="Voltar"><Icon name="arrow-back" color={colors.textMuted} /></Pressable>
        <LogoP size={22} /><Txt size={18} weight="semibold" style={{ flex: 1 }}>Revisão SM-2</Txt>
        <View style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 }}><Muted num>{i + 1} / {queue.length}</Muted></View>
      </Row>
      <Card style={{ flex: 1, justifyContent: 'center', padding: 28, marginBottom: 16 }}>
        <Txt size={28} weight="bold">{card.front}</Txt>
        {shown ? (<>
          <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 24 }} />
          <Txt size={18} color={colors.textMuted} style={{ lineHeight: 28 }}>{card.back}</Txt>
        </>) : null}
      </Card>
    </Screen>
  );
}
