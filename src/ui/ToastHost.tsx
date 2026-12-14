import React, { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { useStore } from '@/state/store';
import { Txt } from './components';
import { colors, radius } from './theme';

// Toast com "Desfazer" (P3: toda mudança é reversível). Some em 5 s.
export function ToastHost() {
  const toast = useStore((s) => s.toast);
  const hide = useStore((s) => s.hideToast);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(hide, 5000);
    return () => clearTimeout(t);
  }, [toast, hide]);
  if (!toast) return null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: 96, zIndex: 100 }}>
      <View accessibilityLiveRegion="polite" style={{ backgroundColor: colors.surface3, borderColor: colors.borderStrong, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', alignItems: 'center' }}>
        <Txt style={{ flex: 1 }}>{toast.text}</Txt>
        {toast.undo ? (
          <Pressable accessibilityRole="button" hitSlop={10} onPress={() => { toast.undo?.(); hide(); }}>
            <Txt weight="bold" color={colors.accent}>Desfazer</Txt>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
