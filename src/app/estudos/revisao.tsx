import { PyreHero } from '@/ui/mascot';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { goBack } from '@/ui/nav';
import { reviewQueue } from '@/engines/flow';
import { waitLabel } from '@/engines/memory';
import { memoryOf, preview, review, type ReviewGrade } from '@/engines';
import { useStore } from '@/state/store';
import { todayISO } from '@/state/time';
import { Button, Card, Gap, Icon, Muted, ProgressTop, Row, Screen, Txt } from '@/ui/components';
import { setBlockStatus } from '@/ui/hooks';
import { colors, radius } from '@/ui/theme';

const GRADES: [ReviewGrade, string][] = [[0, 'Errei'], [1, 'Difícil'], [2, 'Bom'], [3, 'Fácil']];

export default function Revisao() {
  const {subject} = useLocalSearchParams<{subject?:string}>();
  const subjectName = useStore(s=>subject ? s.data.subjects[subject]?.name : undefined);
  const cardsMap = useStore((s) => s.data.cards);
  const put = useStore((s) => s.put);
  const pool = Object.values(cardsMap).filter(c => !subject || c.subjectId === subject);
  const queue = useMemo(() => reviewQueue(pool, Date.now()), [subject]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const [last, setLast] = useState<(typeof cardsMap)[string] | null>(null);
  const card = cardsMap[queue[i]];
  const undo = () => {
    if (!last) return;
    put('cards', last);
    setI(i - 1); setLast(null); setShown(true);
  };
  const nextDue = pool.reduce((min,c) => Math.min(min,memoryOf(c).due), Infinity);
  useEffect(() => {
    if (!card && i < queue.length) { setI(i + 1); setShown(false); setLast(null); }
  }, [card, i, queue.length]);
  const finished = queue.length > 0 && i >= queue.length;
  useEffect(() => {
    if (!finished || Object.values(useStore.getState().data.cards).some(c => memoryOf(c).due <= Date.now())) return;
    const p = useStore.getState().data.blocks[todayISO()];
    if (p?.blocks.some((b) => b.id === 'study-review' && b.status !== 'feito')) setBlockStatus(todayISO(), 'study-review', 'feito', 'Revisão concluída.');
  }, [finished]);

  if (!card && i < queue.length) return null;
  if (!queue.length || i >= queue.length || !card) {
    return (
      <Screen footer={<Button title="Voltar" onPress={() => goBack('/estudos')} />}>
        <Gap h={60} />
        <PyreHero mood={queue.length ? 'curioso' : 'feliz'} size={230} style={{ alignSelf: 'center' }} />
        <Txt size={34} weight="bold" center style={{ marginTop: 32 }}>{queue.length ? 'Revisão concluída' : 'Nada para revisar agora'}</Txt>
        <Muted center num>{queue.length ? queue.length === 1 ? '1 cartão revisado.' : `${queue.length} cartões revisados.` : 'Os próximos cartões aparecem na data certa.'}</Muted>
        {Number.isFinite(nextDue) && <Muted center style={{marginTop:12}}>{nextDue <= Date.now() ? 'Já há cartões disponíveis para outra rodada.' : 'Próxima revisão em ' + waitLabel(nextDue - Date.now())}</Muted>}
      </Screen>
    );
  }
  const labels = preview(memoryOf(card), Date.now());
  const grade = (g: ReviewGrade) => {
    setLast(card);
    put('cards', { id: card.id, subjectId: card.subjectId, front: card.front, back: card.back, memory: review(memoryOf(card), g, Date.now()) });
    setShown(false); setI(i + 1);
  };

  return (
    <Screen footer={
      shown ? (
        <View>
          <Muted style={{ marginBottom: 10 }}>Se esqueceu, marque Errei. Use Difícil se lembrou com esforço.</Muted>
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
        <Txt size={18} weight="semibold" style={{ flex: 1 }} numberOfLines={1}>{subjectName ?? 'Revisão'}</Txt>
        {!!last && <Button title="Desfazer" small variant="ghost" onPress={undo} />}
        <Muted num>{i + 1} de {queue.length}</Muted>
      </Row>
      <Card style={{ minHeight: 260, justifyContent: 'center', padding: 22, marginBottom: 16 }}>
        <Muted size={13} style={{ marginBottom: 12 }}>{shown ? 'Pergunta' : 'Tente responder de memória'}</Muted>
        <Txt size={28} weight="semibold">{card.front}</Txt>
        {shown ? (<>
          <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 24 }} />
          <Txt accessibilityLiveRegion="polite" size={18} color={colors.text} style={{ lineHeight: 28 }}>{card.back}</Txt>
        </>) : null}
      </Card>
    </Screen>
  );
}
