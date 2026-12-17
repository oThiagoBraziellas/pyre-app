import React, { useContext, useEffect, useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { useStore } from '@/state/store';
import { exerciseByName, sequences } from '@/state/catalog';
import { MANNEQUINS, type MannequinKey } from './mannequins';
import { Button, Icon, IconButton, Muted, Row, Txt } from './components';
import { Reduced } from './motion';
import { colors } from './theme';

export function Mannequin({ k, size = 64 }: { k?: MannequinKey; size?: number }) {
  const sex = useStore((s) => s.data.profile.me?.sex);
  const source = k && sex ? MANNEQUINS[k]?.[sex] : undefined;
  if (!source) return (
    <View accessible accessibilityLabel="Demonstração indisponível" style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="barbell-outline" color={colors.textMuted} />
    </View>
  );
  return <Image source={source} cachePolicy="memory-disk" style={{ width: size, height: size }} contentFit="contain" accessibilityLabel="Posição do exercício" />;
}

export function ExerciseDemonstration({ name }: { name: string }) {
  const sex = useStore(s => s.data.profile.me?.sex);
  const pose = sex && exerciseByName(name)?.mannequin;
  const frames = pose && sequences[pose];
  const count = frames?.length ?? 1;
  const [index, setIndex] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [expanded, setExpanded] = useState(false);
  const reduced = useContext(Reduced);
  const [playing, setPlaying] = useState(!reduced);
  const { width } = useWindowDimensions();
  useEffect(() => { if (reduced) setPlaying(false); }, [reduced]);
  useEffect(() => {
    if (!playing || count < 2) return;
    const timer = setInterval(() => setIndex(i => (i + 1) % count), 850 / speed);
    return () => clearInterval(timer);
  }, [playing, count, speed]);

  if (!pose) return <Muted size={14} center>Demonstração indisponível para este exercício.</Muted>;
  const phase = !frames ? 'Referência estática' : index === 0 ? 'Posição inicial' : index === count / 2 ? 'Posição final' : index < count / 2 ? 'Movimento' : 'Retorno';
  return (
    <View style={{ gap: 6, alignItems: 'center' }}>
      <Pressable accessibilityRole="button" accessibilityLabel={expanded ? 'Reduzir demonstração' : 'Ampliar demonstração'}
        onPress={() => setExpanded(!expanded)}>
        <Mannequin k={frames?.[index] ?? pose} size={expanded ? Math.min(360, width - 88) : 145} />
        <View style={{ position: 'absolute', right: 0, top: 0 }}><Icon name={expanded ? 'contract-outline' : 'expand-outline'} size={18} /></View>
      </Pressable>
      <Txt size={13}>{phase}</Txt>
      {frames && <Row style={{ gap: 12 }}>
        <IconButton name="refresh" label="Reiniciar demonstração" onPress={() => setIndex(0)} />
        <IconButton name={playing ? 'pause' : 'play'} label={playing ? 'Pausar demonstração' : 'Reproduzir demonstração'} onPress={() => setPlaying(!playing)} />
        <IconButton name="play-skip-forward" label="Avançar quadro" onPress={() => { setPlaying(false); setIndex((index + 1) % count); }} />
        <Button title={speed + '×'} small variant="ghost" onPress={() => setSpeed(speed === 2 ? 0.5 : speed * 2)} />
      </Row>}
    </View>
  );
}
