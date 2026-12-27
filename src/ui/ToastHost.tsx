import React, { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '@/state/store';
import { Txt } from './components';
import { PyreFace } from './mascot';
import { colors, radius } from './theme';

// Em cima, para não cobrir o descanso nem o botão principal.
// Toast com "Desfazer" (P3: toda mudança é reversível). Some em 5 s.
export function ToastHost() {
  const toast = useStore((s) => s.toast);
  const { top } = useSafeAreaInsets();
  const hide = useStore((s) => s.hideToast);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(hide, 5000);
    return () => clearTimeout(t);
  }, [toast, hide]);
  if (!toast) return null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, top: top + 8, zIndex: 100, alignItems: 'center' }}>
      <View accessibilityLiveRegion="polite" style={{ width: '100%', maxWidth: 480, backgroundColor: colors.surface3, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center' }}>
        <PyreFace size={38} style={{ marginRight: 10 }} />
        <Txt style={{ flex: 1 }}>{toast.text}</Txt>
        {toast.undo ? (
          <Pressable accessibilityRole="button" hitSlop={10} onPress={() => { toast.undo?.(); hide(); }}>
            <Txt weight="semibold" >Desfazer</Txt>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
