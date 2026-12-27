import React, { useContext } from 'react';
import { Platform } from 'react-native';
import type { Settings } from '@/state/models';
import { savePrefs } from '@/state/prefs';
import { useStore } from '@/state/store';
import { Gap, Muted, Screen, TopBar, Txt } from '@/ui/components';
import { Reduced } from '@/ui/motion';
import { goBack } from '@/ui/nav';
import { SwitchRow } from '@/ui/settings';

export default function Aparencia() {
  const settings = useStore((s) => s.data.settings.main);
  const reduced = useContext(Reduced);
  if (!settings) return null;
  const save = (patch: Partial<Settings>) => savePrefs({ settings: patch });
  // Navegador de computador não vibra: a opção só aparece onde tem efeito.
  const vibrates = Platform.OS !== 'web' || (typeof navigator !== 'undefined' && 'vibrate' in navigator && matchMedia('(pointer: coarse)').matches);
  return <Screen>
    <TopBar title="Aparência e acessibilidade" onBack={() => goBack('/configuracoes')} />
    <SwitchRow label="Alto contraste" note="Textos secundários em branco" value={!!settings.highContrast} onChange={(highContrast) => save({ highContrast })} />
    <SwitchRow label="Reduzir movimento" note={reduced && !settings.reduceMotion ? 'Já reduzido pelo seu aparelho' : 'Sem animações de entrada nem figuras em movimento'} value={!!settings.reduceMotion} onChange={(reduceMotion) => save({ reduceMotion })} />
    {vibrates ? <SwitchRow label="Vibrar ao tocar" value={settings.haptics !== false} onChange={(haptics) => save({ haptics })} /> : null}
    <Gap h={18} /><Txt weight="medium">Tamanho do texto</Txt>
    <Muted size={14}>{Platform.OS === 'web' ? 'Segue o zoom do navegador.' : 'Segue o tamanho de fonte escolhido nos ajustes do aparelho.'}</Muted>
  </Screen>;
}
