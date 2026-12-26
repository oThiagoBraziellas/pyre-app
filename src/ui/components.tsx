import { Reduced, useTween } from './motion';
import { sizes, opacity } from './tokens';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator, Animated, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, TextProps,
  TextStyle, View, ViewProps, ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'react-native';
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
      style={[{ fontSize: size, fontFamily: font[weight], color, lineHeight: Math.round(size * (size >= 24 ? 1.2 : 1.4)),
        letterSpacing: size >= 20 ? size * -0.022 : 0 },
        num ? tabular : null, center ? { textAlign: 'center' } : null, style as TextStyle]}
    />
  );
}
export const Muted = (p: TxtProps) => <Txt color={colors.textMuted} {...p} />;
// Título de grupo dentro da tela; `right` recebe a ação do grupo.
export function Section({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <Row style={{ minHeight: sizes.hit, marginTop: 28, gap: 12 }}>
      <Txt size={17} weight="semibold" accessibilityRole="header" style={{ flex: 1 }}>{title}</Txt>
      {right}
    </Row>
  );
}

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

export function Card({ children, style, onPress }: { children: React.ReactNode; style?: ViewStyle; onPress?: () => void }) {
  const body = <View style={[s.card, style]}>{children}</View>;
  return onPress ? <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ flex: style?.flex, opacity: pressed ? opacity.pressed : 1 })}>{body}</Pressable> : body;
}

// Cabeçalho único do app: título à esquerda, ações à direita.
export function TopBar({ title, note, onBack, right }: { title?: string; note?: string; onBack?: () => void; right?: React.ReactNode }) {
  return (
    <Row style={{ paddingTop: 12, paddingBottom: 16, minHeight: 72, gap: 4 }}>
      {onBack ? <View style={{ marginLeft: -14 }}><IconButton name="chevron-back" label="Voltar" onPress={onBack} /></View> : null}
      <View style={{ flex: 1 }}>
        {title ? <Txt size={26} weight="semibold" accessibilityRole="header">{title}</Txt> : null}
        {note ? <Muted size={14}>{note}</Muted> : null}
      </View>
      {right}
    </Row>
  );
}

export function ProgressTop({ value }: { value: number }) {
  return (
    <View style={{ height: 2, backgroundColor: colors.border, overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, height: 2, backgroundColor: colors.text }} />
    </View>
  );
}

// ——— Botões ———
type BtnVariant = 'primary' | 'accent' | 'ghost' | 'outline' | 'danger';
export function Button({ title, onPress, variant = 'primary', icon, iconRight, small, disabled, loading, style, flex }: {
  title: string; onPress?: () => void; variant?: BtnVariant; icon?: IconName; iconRight?: IconName; small?: boolean;
  disabled?: boolean; loading?: boolean; style?: ViewStyle; flex?: boolean;
}) {
  const reduced = React.useContext(Reduced);
  const bg = { primary: colors.text, accent: colors.accent, ghost: colors.surface3, outline: 'transparent', danger: 'transparent' }[variant];
  const fg = { primary: colors.onPrimary, accent: colors.text, ghost: colors.text, outline: colors.text, danger: colors.signal }[variant];
  const border = variant === 'outline' || variant === 'danger' ? colors.borderStrong : 'transparent';
  return (
    <Pressable
      accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled || loading} onPress={() => {
        if (!reduced && Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => {});
        onPress?.();
      }}
      style={({ pressed }) => [{
        backgroundColor: bg, borderColor: border, borderWidth: 1, borderRadius: radius.md,
        minHeight: small ? sizes.hit : 50, paddingHorizontal: small ? 14 : 20, alignItems: 'center', justifyContent: 'center',
        flexDirection: 'row', gap: 8, opacity: disabled ? opacity.disabled : pressed ? opacity.pressed : 1, transform: [{ scale: pressed && !reduced ? 0.985 : 1 }],
      }, flex && { flex: 1 }, style]}
    >
      {loading ? <ActivityIndicator color={fg} /> : (
        <>
          {icon ? <Icon name={icon} size={small ? 16 : 18} color={fg} /> : null}
          <Txt size={small ? 14 : 16} weight="semibold" color={fg} center style={{ flexShrink: 1 }}>{title}</Txt>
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

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  return (
    <Pressable disabled={!onPress} onPress={onPress} hitSlop={5} accessibilityRole={onPress ? 'button' : undefined} accessibilityState={{ selected: !!active }}
      style={{ backgroundColor: active ? colors.text : colors.surface3, borderRadius: radius.sm, paddingHorizontal: 12, height: 34, alignItems: 'center', justifyContent: 'center' }}>
      <Txt size={13} weight="medium" color={active ? colors.onPrimary : colors.textMuted} num>{label}</Txt>
    </Pressable>
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const x = useRef(new Animated.Value(value ? 1 : 0)).current;
  useEffect(() => { Animated.timing(x, { toValue: value ? 1 : 0, duration: 150, useNativeDriver: false }).start(); }, [value, x]);
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value }} onPress={() => onChange(!value)}
      hitSlop={8}
      style={{ width: 46, height: 28, borderRadius: 14, backgroundColor: value ? colors.text : colors.borderStrong, padding: 3 }}>
      <Animated.View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: value ? colors.bg : colors.text, transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, 18] }) }] }} />
    </Pressable>
  );
}

export function Bar({ value, color = colors.text, height = 3 }: { value: number; color?: string; height?: number }) {
  const progress = useTween(Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0);
  return (
    <View style={{ height, backgroundColor: colors.border, borderRadius: height, overflow: 'hidden' }}>
      <Animated.View style={{ height, width: progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }), backgroundColor: color, borderRadius: height }} />
    </View>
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
        fontFamily: font.regular, fontSize: 16, paddingHorizontal: 16, paddingVertical: 14, minHeight: multiline ? 110 : 50, textAlignVertical: multiline ? 'top' : 'center',
}}
    />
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

// Linha de lista: fio fino embaixo, sem caixa.
export function ListItem({ title, subtitle, right, onPress, left }: {
  title: string; subtitle?: string; right?: React.ReactNode; onPress?: () => void; left?: React.ReactNode;
}) {
  return (
    <Pressable disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => [s.item, pressed && { opacity: opacity.pressed }]}>
      {left}
      <View style={{ flex: 1 }}>
        <Txt weight="medium">{title}</Txt>
        {subtitle ? <Muted size={13} num>{subtitle}</Muted> : null}
      </View>
      {right ?? (onPress ? <Icon name="chevron-forward" size={16} color={colors.textDim} /> : null)}
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 18 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.border },
  round: { width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24, borderTopColor: colors.border, borderTopWidth: 1, backgroundColor: colors.bg },
  sheet: { width: '100%', maxWidth: 560, alignSelf: 'center', backgroundColor: colors.surface2, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, padding: 22, paddingBottom: 34, maxHeight: '88%' },
  grabber: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong, marginBottom: 18 },
});
