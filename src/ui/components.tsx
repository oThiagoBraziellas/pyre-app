import { useStore } from '@/state/store';
import { Reduced, useTween } from './motion';
import { hasPyreIcon, PyreIcon } from './PyreIcon';
import { sizes, opacity, typeScale } from './tokens';
import * as Haptics from 'expo-haptics';
import React from 'react';
import {
  ActivityIndicator, Animated, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, TextProps,
  TextStyle, View, ViewProps, ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'react-native';
import { CardLight } from './CardLight';
import { colors, font, radius, tabular } from './theme';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];
export function Icon({ name, size = 20, color = colors.text }: { name: IconName; size?: number; color?: string }) {
  if (hasPyreIcon(name)) return <PyreIcon name={name} size={size} color={color} />;
  return <Ionicons name={name} size={size} color={color} />;
}

// ——— Tipografia ———
type TxtProps = TextProps & {
  size?: number; weight?: keyof typeof font; color?: string; num?: boolean; center?: boolean; style?: TextStyle | TextStyle[];
};
export function Txt({ size = 15, weight = 'regular', color = colors.text, num, center, style, ...rest }: TxtProps) {
  const contrast = useStore(s => s.data.settings.main?.highContrast);
  const foreground = contrast && (color === colors.textMuted || color === colors.textDim) ? colors.text : color;
  return (
    <Text
      {...rest}
      style={[{ fontSize: size, fontFamily: font[weight], color: foreground, lineHeight: Math.round(size * 1.3) },
        size >= typeScale.title && !num ? { letterSpacing: -0.02 * size } : null,
        num ? tabular : null, center ? { textAlign: 'center' } : null, style as TextStyle]}
    />
  );
}
export const H1 = (p: TxtProps) => <Txt size={30} weight="bold" {...p} />;
export const H2 = (p: TxtProps) => <Txt size={20} weight="bold" {...p} />;
export const Muted = (p: TxtProps) => <Txt color={colors.textMuted} {...p} />;
export const Label = (p: TxtProps) => <Txt size={12} weight="semibold" color={colors.textMuted} style={{ letterSpacing: 0.8, textTransform: 'uppercase' }} {...p} />;

// ——— Logo (símbolo P com corte a 45°) ———
export function LogoP({ size = 28, color = colors.text }: { size?: number; color?: string }) {
  const width = Math.max(24, size);
  return <Image source={require('../../assets/symbol.png')} accessibilityLabel="PYRE"
    style={{ width, height: width * 278 / 198, tintColor: color }} />;
}
export function Wordmark() {
  return <Image source={require('../../assets/wordmark.png')} accessibilityLabel="PYRE"
    style={{ width: 100, height: 100 * 114 / 523 }} />;
}

// ——— Layout ———
export function Screen({ children, scroll = true, padded = true, footer, style }: {
  children: React.ReactNode; scroll?: boolean; padded?: boolean; footer?: React.ReactNode; style?: ViewStyle;
}) {
  const inner = padded ? { paddingHorizontal: 20, paddingBottom: 32 } : null;
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      {scroll ? (
        <ScrollView contentContainerStyle={[inner, style]} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      ) : (
        <View style={[{ flex: 1 }, inner, style]}>{children}</View>
      )}
      {footer ? <View style={s.footer}>{footer}</View> : null}
    </SafeAreaView>
  );
}

export function Row({ style, ...p }: ViewProps & { style?: ViewStyle | ViewStyle[] }) {
  return <View {...p} style={[{ flexDirection: 'row', alignItems: 'center' }, style as ViewStyle]} />;
}
export const Gap = ({ h = 12, w }: { h?: number; w?: number }) => <View style={{ height: w ? undefined : h, width: w }} />;

export function Card({ children, style, accent, highlight, featured, onPress }: {
  children: React.ReactNode; style?: ViewStyle; accent?: boolean; highlight?: boolean; featured?: boolean; onPress?: () => void;
}) {
  const reduced = React.useContext(Reduced);
  const body = (
    <View style={[s.card, highlight && { borderColor: colors.bordeaux }, style]}>
      {highlight || featured ? <CardLight active={!!highlight} /> : null}
      {accent ? <View style={s.accentBar} /> : null}
      {children}
    </View>
  );
  return onPress ? <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ flex: style?.flex, opacity: pressed ? opacity.pressed : 1, transform: [{ scale: pressed && !reduced ? 0.985 : 1 }] })}>{body}</Pressable> : body;
}

export function TopBar({ title, onBack, right, left }: { title?: string; onBack?: () => void; right?: React.ReactNode; left?: React.ReactNode }) {
  return (
    <Row style={{ paddingVertical: 12, justifyContent: 'space-between', minHeight: 56 }}>
      <Row style={{ flex: 1 }}>
        {onBack ? (
          <Pressable accessibilityLabel="Voltar" onPress={onBack} hitSlop={12} style={s.round}><Icon name="chevron-back" /></Pressable>
        ) : null}
        {left}
      </Row>
      {title ? <Txt size={17} weight="semibold" center style={{ flex: 2 }}>{title}</Txt> : null}
      <Row style={{ flex: 1, justifyContent: 'flex-end' }}>{right}</Row>
    </Row>
  );
}

export function ProgressTop({ value }: { value: number }) {
  return <Bar value={value} height={4} />;
}

// ——— Botões ———
type BtnVariant = 'primary' | 'accent' | 'ghost' | 'outline' | 'danger';
export function useTapFeedback() {
  const reduced = React.useContext(Reduced);
  return () => {
    if (!reduced && useStore.getState().data.settings.main?.haptics !== false) {
      void Haptics.selectionAsync().catch(() => {});
    }
  };
}

export function Button({ title, onPress, variant = 'primary', icon, iconRight, small, disabled, loading, style, flex }: {
  title: string; onPress?: () => void; variant?: BtnVariant; icon?: IconName; iconRight?: IconName; small?: boolean;
  disabled?: boolean; loading?: boolean; style?: ViewStyle; flex?: boolean;
}) {
  const reduced = React.useContext(Reduced);
  const tap = useTapFeedback();
  const bg = { primary: colors.text, accent: colors.accent, ghost: colors.surface3, outline: 'transparent', danger: colors.bordeaux }[variant];
  const fg = { primary: colors.onPrimary, accent: colors.text, ghost: colors.text, outline: colors.text, danger: colors.text }[variant];
  const border = variant === 'outline' ? colors.borderStrong : variant === 'danger' ? colors.bordeaux : 'transparent';
  return (
    <Pressable
      accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled || loading} onPress={() => {
        tap();
        onPress?.();
      }}
      style={({ pressed }) => [{
        backgroundColor: bg, borderColor: border, borderWidth: 1, borderRadius: radius.pill,
        minHeight: small ? sizes.hit : 54, paddingHorizontal: small ? 16 : 22, alignItems: 'center', justifyContent: 'center',
        flexDirection: 'row', gap: 8, opacity: disabled ? opacity.disabled : pressed ? opacity.pressed : 1, transform: [{ scale: pressed && !reduced ? 0.97 : 1 }],
      }, flex && { flex: 1 }, style]}
    >
      {loading ? <ActivityIndicator color={fg} /> : (
        <>
          {icon ? <Icon name={icon} size={small ? 16 : 18} color={fg} /> : null}
          <Txt size={small ? 14 : 16} weight="semibold" color={fg}>{title}</Txt>
          {iconRight ? <Icon name={iconRight} size={small ? 16 : 18} color={fg} /> : null}
        </>
      )}
    </Pressable>
  );
}
export function IconButton({ name, onPress, label, color }: { name: IconName; onPress?: () => void; label: string; color?: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={10} style={s.round}>
      <Icon name={name} color={color} />
    </Pressable>
  );
}

export function Chip({ label, active, onPress, tone }: { label: string; active?: boolean; onPress?: () => void; tone?: 'accent' | 'ok' | 'muted' }) {
  const bg = active ? colors.text : tone === 'accent' ? colors.accent : tone === 'ok' ? colors.okSoft : colors.surface3;
  const fg = active ? colors.onPrimary : tone === 'ok' ? colors.ok : tone === 'muted' ? colors.textMuted : colors.text;
  return (
    <Pressable disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? 'button' : undefined} aria-pressed={onPress ? active : undefined}
      style={{ backgroundColor: bg, borderRadius: radius.pill, paddingHorizontal: 14, minHeight: sizes.hit, justifyContent: 'center', borderWidth: 1, borderColor: active ? colors.text : colors.border }}>
      <Txt size={13} weight="medium" color={fg} num>{label}</Txt>
    </Pressable>
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const tap = useTapFeedback();
  const x = useTween(value ? 1 : 0, 150);
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} aria-checked={value} hitSlop={7} onPress={() => { onChange(!value); tap(); }}
      style={{ width: 52, height: 30, borderRadius: 15, backgroundColor: value ? colors.accent : colors.borderStrong, padding: 3 }}>
      <Animated.View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: colors.text, transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, 22] }) }] }} />
    </Pressable>
  );
}

export function Bar({ value, color = colors.accent, height = 6 }: { value: number; color?: string; height?: number }) {
  const progress = useTween(Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0);
  return (
    <View style={{ height, backgroundColor: colors.border, borderRadius: height, overflow: 'hidden' }}>
      <Animated.View style={{ height, width: progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }), backgroundColor: color, borderRadius: height }} />
    </View>
  );
}
// Barra segmentada (macros na Dieta, destaques de carga)
export function Segments({ value, total = 10, color = colors.accent }: { value: number; total?: number; color?: string }) {
  const filled = Math.round(Math.max(0, Math.min(1, value)) * total);
  return (
    <Row style={{ gap: 4 }}>
      {Array.from({ length: total }).map((_, i) => (
        <View key={i} style={{ flex: 1, height: 7, transform: [{ skewX: '-35deg' }], borderRadius: 1, backgroundColor: i < filled ? color : colors.borderStrong }} />
      ))}
    </Row>
  );
}

type FieldProps = Pick<React.ComponentProps<typeof TextInput>,
  'value' | 'onChangeText' | 'placeholder' | 'keyboardType' | 'multiline' | 'autoFocus' | 'maxLength' | 'autoComplete'> & {
  secure?: boolean;
  label?: string;
  variant?: 'form' | 'message' | 'search' | 'title';
  onSend?: () => void;
  sendLabel?: string;
  disabled?: boolean;
};

export function Field({ label, secure, variant = 'form', onSend, sendLabel = 'Enviar', disabled, ...input }: FieldProps) {
  const [focused, setFocused] = React.useState(false);
  const tap = useTapFeedback();
  const focus = useTween(focused ? 1 : 0, 150);
  const ready = !!input.value?.trim() && !disabled;
  const action = useTween(ready ? 1 : 0, 160);
  const message = variant === 'message';
  const search = variant === 'search';
  const title = variant === 'title';
  const submit = () => {
    if (!disabled && onSend) { tap(); onSend(); }
  };
  return (
    <Animated.View style={{ flexDirection: 'row', alignItems: 'center', minWidth: 0,
      flex: variant === 'form' ? undefined : 1, gap: 8, paddingLeft: title ? 4 : 16, paddingRight: message ? 4 : 12,
      minHeight: title ? sizes.hit : 52, borderRadius: message ? radius.pill : radius.lg,
      backgroundColor: focus.interpolate({ inputRange: [0, 1], outputRange: [title ? colors.bg : colors.surface2, colors.surface3] }) }}>
      {search && <Icon name="search" color={colors.textMuted} />}
      <TextInput {...input} accessibilityLabel={label ?? input.placeholder} secureTextEntry={secure}
        placeholderTextColor={colors.textDim} selectionColor={colors.accent} cursorColor={colors.accent}
        autoCapitalize={input.autoComplete === 'name' ? 'words' : message ? 'sentences' : 'none'}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        returnKeyType={message ? 'send' : search ? 'search' : undefined} onSubmitEditing={message ? submit : undefined}
        style={{ flex: 1, minWidth: 0, color: colors.text, fontFamily: title ? font.bold : font.regular,
          fontSize: title ? 24 : 16, padding: 0, paddingVertical: input.multiline ? 14 : 0,
          minHeight: input.multiline ? 110 : sizes.hit, textAlignVertical: input.multiline ? 'top' : 'center' }} />
      {search && !!input.value && <Pressable accessibilityRole="button" accessibilityLabel="Limpar" hitSlop={10}
        onPress={() => input.onChangeText?.('')}><Icon name="close-circle" color={colors.textMuted} /></Pressable>}
      {message && <Pressable accessibilityRole="button" accessibilityLabel={sendLabel} disabled={disabled}
        onPress={submit} style={({ pressed }) => ({ opacity: pressed ? opacity.pressed : 1 })}>
        <Animated.View style={{ width: sizes.hit, height: sizes.hit, borderRadius: radius.pill, alignItems: 'center',
          justifyContent: 'center', backgroundColor: action.interpolate({ inputRange: [0, 1], outputRange: [colors.borderStrong, colors.text] }),
          transform: [{ scale: action.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1] }) }] }}>
          <Icon name="arrow-up" color={ready ? colors.onPrimary : colors.textMuted} />
        </Animated.View>
      </Pressable>}
    </Animated.View>
  );
}

// Folha inferior (sheet) — usada no replanejamento, troca e porção TACO.
export function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: React.ReactNode }) {
  const reduced = React.useContext(Reduced);
  return (
    <Modal visible={visible} transparent animationType={reduced ? 'none' : 'slide'} onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' }} onPress={onClose} accessibilityLabel="Fechar" />
      <View style={s.sheet}>
        <View style={s.grabber} />
        {children}
      </View>
    </Modal>
  );
}

export function ListItem({ title, subtitle, right, onPress, left }: {
  title: string; subtitle?: string; right?: React.ReactNode; onPress?: () => void; left?: React.ReactNode;
}) {
  return (
    <Card onPress={onPress} style={{ paddingVertical: 16 }}>
      <Row style={{ gap: 12 }}>
        {left}
        <View style={{ flex: 1 }}>
          <Txt size={16} weight="semibold">{title}</Txt>
          {subtitle ? <Muted size={14} num style={{ marginTop: 2 }}>{subtitle}</Muted> : null}
        </View>
        {right ?? (onPress ? <Icon name="chevron-forward" color={colors.textMuted} /> : null)}
      </Row>
    </Card>
  );
}

export function Empty({ text }: { text: string }) {
  return <Muted center style={{ paddingVertical: 24 }}>{text}</Muted>;
}

const s = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderTopColor: colors.borderStrong, borderWidth: 1, borderRadius: radius.card, padding: 18, overflow: 'hidden' },
  accentBar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, backgroundColor: colors.accent },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface3, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24, borderTopColor: colors.border, borderTopWidth: 1, backgroundColor: colors.bg },
  sheet: { width: '100%', maxWidth: 640, alignSelf: 'center', backgroundColor: colors.surface2, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, borderColor: colors.border, borderWidth: 1, padding: 22, paddingBottom: 34, maxHeight: '88%' },
  grabber: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: colors.borderStrong, marginBottom: 18 },
});
