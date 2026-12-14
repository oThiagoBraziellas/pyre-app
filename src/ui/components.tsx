import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator, Animated, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, TextProps,
  TextStyle, View, ViewProps, ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';
import { colors, font, radius, tabular } from './theme';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];
export function Icon({ name, size = 20, color = colors.text }: { name: IconName; size?: number; color?: string }) {
  return <Ionicons name={name} size={size} color={color} />;
}

// ——— Tipografia ———
type TxtProps = TextProps & {
  size?: number; weight?: keyof typeof font; color?: string; num?: boolean; center?: boolean; style?: TextStyle | TextStyle[];
};
export function Txt({ size = 15, weight = 'regular', color = colors.text, num, center, style, ...rest }: TxtProps) {
  return (
    <Text
      {...rest}
      style={[{ fontSize: size, fontFamily: font[weight], color, lineHeight: Math.round(size * 1.3) },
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
  return (
    <Svg width={size} height={size * 1.25} viewBox="0 0 100 125">
      <Path fillRule="evenodd" fill={color} d="M30 0 H100 V64 L74 90 H44 V125 H0 V30 Z M44 28 V62 H70 V28 Z" />
    </Svg>
  );
}
export function Wordmark({ size = 32, color = colors.text }: { size?: number; color?: string }) {
  return <Txt size={size} weight="extrabold" color={color} style={{ letterSpacing: size * 0.18, fontStyle: 'italic' }}>PYRE</Txt>;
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

export function Card({ children, style, accent, highlight, onPress }: {
  children: React.ReactNode; style?: ViewStyle; accent?: boolean; highlight?: boolean; onPress?: () => void;
}) {
  const body = (
    <View style={[s.card, highlight && { borderColor: colors.accent, borderWidth: 1.5 }, style]}>
      {accent ? <View style={s.accentBar} /> : null}
      {children}
    </View>
  );
  return onPress ? <Pressable accessibilityRole="button" onPress={onPress} style={style?.flex ? { flex: style.flex } : undefined}>{body}</Pressable> : body;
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
  return (
    <View style={{ height: 4, backgroundColor: colors.border, borderRadius: 2, overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, height: 4, backgroundColor: colors.accent }} />
    </View>
  );
}

// ——— Botões ———
type BtnVariant = 'primary' | 'accent' | 'ghost' | 'outline' | 'danger';
export function Button({ title, onPress, variant = 'primary', icon, iconRight, small, disabled, loading, style, flex }: {
  title: string; onPress?: () => void; variant?: BtnVariant; icon?: IconName; iconRight?: IconName; small?: boolean;
  disabled?: boolean; loading?: boolean; style?: ViewStyle; flex?: boolean;
}) {
  const bg = { primary: colors.text, accent: colors.accent, ghost: colors.surface3, outline: 'transparent', danger: 'transparent' }[variant];
  const fg = { primary: colors.onPrimary, accent: colors.text, ghost: colors.text, outline: colors.text, danger: colors.accent }[variant];
  const border = variant === 'outline' ? colors.borderStrong : variant === 'danger' ? colors.bordeaux : 'transparent';
  return (
    <Pressable
      accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled || loading} onPress={onPress}
      style={({ pressed }) => [{
        backgroundColor: bg, borderColor: border, borderWidth: 1, borderRadius: small ? radius.pill : radius.pill,
        height: small ? 40 : 54, paddingHorizontal: small ? 16 : 22, alignItems: 'center', justifyContent: 'center',
        flexDirection: 'row', gap: 8, opacity: disabled ? 0.4 : pressed ? 0.8 : 1,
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
    <Pressable disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? 'button' : undefined}
      style={{ backgroundColor: bg, borderRadius: radius.pill, paddingHorizontal: 14, height: 34, justifyContent: 'center', borderWidth: 1, borderColor: active ? colors.text : colors.border }}>
      <Txt size={13} weight="medium" color={fg} num>{label}</Txt>
    </Pressable>
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const x = useRef(new Animated.Value(value ? 1 : 0)).current;
  useEffect(() => { Animated.timing(x, { toValue: value ? 1 : 0, duration: 150, useNativeDriver: false }).start(); }, [value, x]);
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value }} onPress={() => onChange(!value)}
      style={{ width: 52, height: 30, borderRadius: 15, backgroundColor: value ? colors.accent : colors.borderStrong, padding: 3 }}>
      <Animated.View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: colors.text, transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, 22] }) }] }} />
    </Pressable>
  );
}

export function Bar({ value, color = colors.accent, height = 6 }: { value: number; color?: string; height?: number }) {
  return (
    <View style={{ height, backgroundColor: colors.border, borderRadius: height, overflow: 'hidden' }}>
      <View style={{ height, width: `${Math.max(0, Math.min(1, value)) * 100}%`, backgroundColor: color, borderRadius: height }} />
    </View>
  );
}
// Barra segmentada (macros na Dieta, destaques de carga)
export function Segments({ value, total = 10, color = colors.accent }: { value: number; total?: number; color?: string }) {
  const filled = Math.round(Math.max(0, Math.min(1, value)) * total);
  return (
    <Row style={{ gap: 6 }}>
      {Array.from({ length: total }).map((_, i) => (
        <View key={i} style={{ flex: 1, height: 12, borderRadius: 4, backgroundColor: i < filled ? color : colors.surface3 }} />
      ))}
    </Row>
  );
}

export function Field({ value, onChangeText, placeholder, keyboardType, secure, multiline, autoFocus, label }: {
  value: string; onChangeText: (t: string) => void; placeholder?: string; keyboardType?: 'default' | 'numeric' | 'email-address' | 'decimal-pad';
  secure?: boolean; multiline?: boolean; autoFocus?: boolean; label?: string;
}) {
  return (
    <TextInput
      accessibilityLabel={label ?? placeholder} value={value} onChangeText={onChangeText} placeholder={placeholder}
      placeholderTextColor={colors.textDim} keyboardType={keyboardType} secureTextEntry={secure} multiline={multiline}
      autoFocus={autoFocus} autoCapitalize="none"
      style={{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md, color: colors.text,
        fontFamily: font.regular, fontSize: 16, paddingHorizontal: 16, paddingVertical: 14, minHeight: multiline ? 110 : 52, textAlignVertical: multiline ? 'top' : 'center',
        ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null) }}
    />
  );
}

// Folha inferior (sheet) — usada no replanejamento, troca e porção TACO.
export function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: React.ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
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
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: 18, overflow: 'hidden' },
  accentBar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, backgroundColor: colors.accent },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface3, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24, borderTopColor: colors.border, borderTopWidth: 1, backgroundColor: colors.bg },
  sheet: { backgroundColor: colors.surface2, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderColor: colors.border, borderWidth: 1, padding: 22, paddingBottom: 34, maxHeight: '88%' },
  grabber: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: colors.borderStrong, marginBottom: 18 },
});
