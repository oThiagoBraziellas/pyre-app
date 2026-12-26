import React, { useRef, useState } from 'react';
import { ActivityIndicator, TextInput } from 'react-native';
import { useStore } from '@/state/store';
import { IconButton, Row } from '../components';
import { colors, font, radius } from '../theme';
import { uuid, why } from './state';

/** Campo de escrever e enviar. O texto só some depois que o servidor confirma; tentar de novo usa o mesmo id e não duplica. */
export function Composer({ placeholder, max, onSend }: { placeholder: string; max: number; onSend: (text: string, id: string) => Promise<void> }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const sending = useRef(false); const draft = useRef({ text: '', id: '' });
  const send = async () => {
    const t = text.trim(); if (!t || sending.current) return;
    sending.current = true; setBusy(true);
    if (draft.current.text !== t) draft.current = { text: t, id: uuid() };
    try { await onSend(t, draft.current.id); draft.current = { text: '', id: '' }; setText(''); } catch (e) { useStore.getState().showToast(why(e)); } finally { sending.current = false; setBusy(false); }
  };
  return <Row style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radius.lg, paddingLeft: 14, paddingRight: 4, minHeight: 52 }}>
    <TextInput testID="composer" accessibilityLabel={placeholder} placeholder={placeholder} placeholderTextColor={colors.textDim} value={text} onChangeText={setText} maxLength={max} onSubmitEditing={send} submitBehavior="submit"
      style={{ flex: 1, minWidth: 0, color: colors.text, fontFamily: font.regular, fontSize: 16, minHeight: 48 }} />
    {busy ? <ActivityIndicator color={colors.text} style={{ width: 44 }} /> : <IconButton name="arrow-up-circle" size={32} label="Enviar" color={text.trim() ? colors.accent : colors.textDim} onPress={send} />}
  </Row>;
}
