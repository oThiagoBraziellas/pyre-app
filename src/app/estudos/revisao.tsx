import { PyreHero } from '@/ui/mascot';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { goBack } from '@/ui/nav';
import { isDue, memoryOf, preview, review, type ReviewGrade } from '@/engines';
import { useStore } from '@/state/store';
import { todayISO } from '@/state/time';
import { Button, Card, Gap, Icon, Muted, ProgressTop, Row, Screen, Txt } from '@/ui/components';
import { setBlockStatus } from '@/ui/hooks';
import { colors, radius } from '@/ui/theme';

const GRADES: [ReviewGrade, string][] = [[0, 'Errei'], [1, 'Difícil'], [2, 'Bom'], [3, 'Fácil']];

export default function Revisao() {
  const cardsMap = useStore((s) => s.data.cards);
  const put = useStore((s) => s.put);
  const queue = useMemo(() => Object.values(cardsMap).filter((c) => isDue(c, Date.now())).map((c) => c.id), []); // eslint-disable-line react-hooks/exhaustive-deps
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
        <Gap h={60} />
        <PyreHero mood={queue.length ? 'curioso' : 'feliz'} size={230} style={{ alignSelf: 'center' }} />
        <Txt size={34} weight="bold" center style={{ marginTop: 32 }}>{queue.length ? 'Revisão concluída' : 'Nada para revisar agora'}</Txt>
        <Muted center num>{queue.length ? queue.length === 1 ? '1 cartão revisado.' : `${queue.length} cartões revisados.` : 'Os próximos cartões aparecem na data certa.'}</Muted>
      </Screen>
    );
  }
  const labels = preview(memoryOf(card), Date.now());
  const grade = (g: ReviewGrade) => {
    put('cards', { id: card.id, subjectId: card.subjectId, front: card.front, back: card.back, memory: review(memoryOf(card), g, Date.now()) });
    setShown(false); setI(i + 1);
  };

  return (
    <Screen scroll={false} footer={
      shown ? (
        <View>
          <Muted style={{ marginBottom: 10 }}>Você lembrou?</Muted>
          <Row style={{ gap: 8 }}>
            {GRADES.map(([g, l]) => (
              <Pressable key={g} onPress={() => grade(g)} accessibilityRole="button" accessibilityLabel={`${l}, próximo em ${labels[g]}`}
                style={{ flex: 1, minHeight: 60, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: g === 2 ? colors.accent : colors.surface3 }}>
                <Txt size={15} weight="semibold" color={g === 2 ? colors.onPrimary : colors.text}>{l}</Txt>
                <Txt size={13} num color={g === 2 ? colors.onPrimary : colors.textMuted}>{labels[g]}</Txt>
              </Pressable>
            ))}
          </Row>
        </View>
      ) : <Button title="Mostrar resposta" onPress={() => setShown(true)} />
    }>
      <Gap h={6} /><ProgressTop value={i / queue.length} />
      <Row style={{ paddingVertical: 14, gap: 12 }}>
        <Pressable accessibilityRole="button" hitSlop={12} onPress={() => goBack('/estudos')} accessibilityLabel="Voltar"><Icon name="arrow-back" color={colors.textMuted} /></Pressable>
        <Txt size={18} weight="semibold" style={{ flex: 1 }}>Revisão</Txt>
        <Muted num>{i + 1} de {queue.length}</Muted>
      </Row>
      <Card style={{ flex: 1, justifyContent: 'center', padding: 28, marginBottom: 16 }}>
        <Txt size={28} weight="semibold">{card.front}</Txt>
        {shown ? (<>
          <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 24 }} />
          <Txt size={18} color={colors.textMuted} style={{ lineHeight: 28 }}>{card.back}</Txt>
        </>) : null}
      </Card>
    </Screen>
  );
}
