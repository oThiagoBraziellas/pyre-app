import { useStore } from '@/state/store';
import { Reduced, useTween } from './motion';
import { sizes, opacity } from './tokens';
import * as Haptics from 'expo-haptics';
import React, { useRef, useState } from 'react';
import {
  ActivityIndicator, Animated, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, TextProps,
  TextStyle, View, ViewProps, ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { icons } from './icons';
import { Image } from 'react-native';
import { colors, font, radius, tabular } from './theme';
import { BarSpace } from './layout/bar';

export type IconName = keyof typeof icons;
export function Icon({ name, size = 20, color = colors.text }: { name: IconName; size?: number; color?: string }) {
  return <Svg width={size} height={size} viewBox="0 0 256 256" aria-hidden><Path d={icons[name]} fill={color} /></Svg>;
}

// ——— Tipografia ———
const systemContrast = Platform.OS === 'web' && typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-contrast: more)').matches;
type TxtProps = TextProps & {
  size?: number; weight?: keyof typeof font; color?: string; num?: boolean; center?: boolean; style?: TextStyle | TextStyle[];
};
export function Txt({ size = 15, weight = 'regular', color = colors.text, num, center, style, ...rest }: TxtProps) {
  const contrast = (useStore((s) => s.data.settings.main?.highContrast) || systemContrast) && (color === colors.textMuted || color === colors.textDim);
  return (
    <Text
      {...rest}
      style={[{ fontSize: size, fontFamily: font[num && size >= 20 && weight !== 'medium' ? 'bold' : weight], color: contrast ? colors.text : color, lineHeight: Math.round(size * (size >= 40 ? 1.04 : size >= 24 ? 1.14 : 1.4)),
        letterSpacing: size >= 40 ? size * -0.045 : size >= 20 ? size * -0.026 : 0 },
        num ? tabular : null, center ? { textAlign: 'center' } : null, style as TextStyle]}
    />
  );
}
export const Muted = (p: TxtProps) => <Txt color={colors.textMuted} {...p} />;
// Título de grupo dentro da tela; `right` recebe a ação do grupo.
export function Section({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <Row style={{ minHeight: sizes.hit, marginTop: 22, marginBottom: 6, gap: 12 }}>
      <Txt size={15} weight="semibold" color={colors.textMuted} accessibilityRole="header" style={{ flex: 1 }}>{title}</Txt>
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
  const bar = React.useContext(BarSpace);
  const inner = padded ? { paddingHorizontal: 20, paddingBottom: footer ? 32 : 32 + bar } : null;
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      {scroll ? (
        <ScrollView contentContainerStyle={[inner, style]} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      ) : (
        <View style={[{ flex: 1 }, inner, style]}>{children}</View>
      )}
      {footer ? <View style={[s.footer, bar ? { paddingBottom: bar } : null]}>{footer}</View> : null}
    </SafeAreaView>
  );
}

export function Row({ style, ...p }: ViewProps & { style?: ViewStyle | ViewStyle[] }) {
  return <View {...p} style={[{ flexDirection: 'row', alignItems: 'center' }, style as ViewStyle]} />;
}
export const Gap = ({ h = 12, w }: { h?: number; w?: number }) => <View style={{ height: w ? undefined : h, width: w }} />;

export function Card({ children, style, onPress }: { children: React.ReactNode; style?: ViewStyle; onPress?: () => void }) {
  const body = <View style={[s.card, style]}>{children}</View>;
  return onPress ? <Press accessibilityRole="button" onPress={onPress} box={style?.flex ? { flex: style.flex } : undefined}>{body}</Press> : body;
}

/** Bloco do painel: rótulo em cima, número grande embaixo. */
export function Tile({ icon, title, value, note, onPress, style, children }: { icon: IconName; title: string; value?: React.ReactNode; note?: string; onPress?: () => void; style?: ViewStyle; children?: React.ReactNode }) {
  return (
    <Card style={{ flex: 1, minHeight: 122, gap:12, justifyContent: 'space-between', ...style }} onPress={onPress}>
      <Row style={{ gap: 6 }}><Icon name={icon} size={16} color={colors.textMuted} /><Txt size={14} weight="medium" color={colors.textMuted} style={{ flex: 1 }} numberOfLines={2}>{title}</Txt></Row>
      {children}
      <View>{value !== undefined ? <Txt size={26} weight="bold">{value}</Txt> : null}{note ? <Muted size={13} num numberOfLines={2}>{note}</Muted> : null}</View>
    </Card>
  );
}

// Cabeçalho único do app: título à esquerda.
export function TopBar({ title, note, onBack, left, right }: { title?: string; note?: string; onBack?: () => void; left?: React.ReactNode; right?: React.ReactNode }) {
  const nav = <Row style={{ minHeight: 44, gap: 8 }}>
    <Row style={{ flex: 1, marginLeft: -12 }}>{onBack ? <IconButton name="chevron-back" label="Voltar" onPress={onBack} /> : left}</Row>
    <Row style={{ marginRight: -12 }}>{right}</Row>
  </Row>;
  return <View style={{ paddingTop: 6, paddingBottom: 14 }}>
    {nav}
    {title ? <Txt size={28} weight="bold" accessibilityRole="header" style={{ marginTop: 2 }}>{title}</Txt> : null}
    {note ? <Muted size={14} style={{ marginTop: 2 }}>{note}</Muted> : null}
  </View>;
}

export function ProgressTop({ value }: { value: number }) {
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel="Progresso" accessibilityValue={{min:0,max:100,now:Math.round(100*Math.max(0, Math.min(1,value || 0)))}} style={{ height: 2, backgroundColor: colors.border, overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, height: 2, backgroundColor: colors.accent }} />
    </View>
  );
}

// Aperta e volta com mola. Usado em tudo que se toca.
export function Press({ children, style, box, ...rest }: Omit<React.ComponentProps<typeof Pressable>, 'style' | 'children'> & { children: React.ReactNode; style?: ViewStyle | (ViewStyle | false | undefined)[]; box?: ViewStyle }) {
  const reduced = React.useContext(Reduced);
  const t = useRef(new Animated.Value(1)).current;
  const to = (toValue: number) => { if (!reduced) Animated.spring(t, { toValue, speed: 40, bounciness: toValue === 1 ? 14 : 0, useNativeDriver: Platform.OS !== 'web' }).start(); };
  return (
    <Animated.View style={[box, { transform: [{ scale: t }] }]}>
      <Pressable {...rest} onPressIn={() => to(0.955)} onPressOut={() => to(1)} style={style as ViewStyle}>{children}</Pressable>
    </Animated.View>
  );
}

// ——— Botões ———
export function useTapFeedback() {
  const reduced = React.useContext(Reduced);
  return () => { if (!reduced && useStore.getState().data.settings.main?.haptics !== false) void Haptics.selectionAsync().catch(() => {}); };
}
type BtnVariant = 'primary' | 'light' | 'dark' | 'ghost' | 'outline' | 'danger';
export function Button({ title, onPress, variant = 'primary', icon, iconRight, small, disabled, loading, style, flex, plain, testID }: {
  title: string; onPress?: () => void; variant?: BtnVariant; icon?: IconName; iconRight?: IconName; small?: boolean;
  disabled?: boolean; loading?: boolean; style?: ViewStyle; flex?: boolean; plain?: boolean; testID?: string;
}) {
  const tap = useTapFeedback();
  const bg = { primary: colors.text, light: colors.text, dark: colors.surface3, ghost: colors.surface3, outline: 'transparent', danger: 'transparent' }[variant];
  const fg = { primary: colors.onLight, light: colors.onLight, dark: colors.text, ghost: colors.text, outline: colors.text, danger: colors.danger }[variant];
  const border = !plain && (variant === 'outline' || variant === 'danger') ? colors.borderStrong : 'transparent';
  return (
    <Press box={{ ...(flex ? { flex: 1 } : null), ...style }}
      testID={testID} accessibilityRole="button" aria-disabled={disabled} disabled={disabled || loading} onPress={() => {
        tap();
        onPress?.();
      }}
      style={{
        backgroundColor: bg, borderColor: border, borderWidth: 1, borderRadius: radius.pill,
        minHeight: small ? sizes.hit : 54, paddingHorizontal: small ? 16 : 22, alignItems: 'center', justifyContent: 'center',
        flexDirection: 'row', gap: 8, opacity: disabled ? opacity.disabled : 1,
      }}
    >
      {loading ? <ActivityIndicator color={fg} /> : (
        <>
          {icon ? <Icon name={icon} size={small ? 16 : 18} color={fg} /> : null}
          <Txt size={small ? 14 : 17} weight={small ? 'semibold' : 'bold'} color={fg} center style={{ flexShrink: 1 }}>{title}</Txt>
          {iconRight ? <Icon name={iconRight} size={small ? 16 : 18} color={fg} /> : null}
        </>
      )}
    </Press>
  );
}
export function IconButton({ name, onPress, label, color, dot, size }: { name: IconName; onPress?: () => void; label: string; color?: string; /** novidade não vista */ dot?: boolean; size?: number }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={dot ? `${label}, com novidade` : label} onPress={onPress} hitSlop={dot === undefined ? 10 : 0} style={s.round}>
      <Icon name={name} color={color} size={size} />
      {dot ? <View aria-hidden style={{ position: 'absolute', top: 9, right: 9, width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent, borderWidth: 2, borderColor: colors.bg }} /> : null}
    </Pressable>
  );
}

/** Botão que fica escolhido: a web diz "pressionado"; iOS e Android dizem "selecionado". */
export const picked = (on: boolean) => Platform.OS === 'web' ? { 'aria-pressed': on } : { 'aria-selected': on };

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  return (
    <Pressable disabled={!onPress} onPress={onPress} hitSlop={5} accessibilityRole={onPress ? 'button' : undefined} {...(onPress && picked(!!active))}
      style={{ backgroundColor: active ? colors.text : colors.surface3, borderRadius: radius.pill, paddingHorizontal: 14, minHeight: 36, paddingVertical: 6, maxWidth: '100%', alignItems: 'center', justifyContent: 'center' }}>
      <Txt size={13} weight="medium" color={active ? colors.onLight : colors.textMuted} num>{label}</Txt>
    </Pressable>
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const tap = useTapFeedback();
  const x = useTween(value ? 1 : 0, 150);
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} aria-checked={value} onPress={() => { onChange(!value); tap(); }}
      hitSlop={8}
      style={{ width: 46, height: 28, borderRadius: 14, backgroundColor: value ? colors.accent : colors.borderStrong, padding: 3 }}>
      <Animated.View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: colors.text, transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, 18] }) }] }} />
    </Pressable>
  );
}

export function Bar({ value, color = colors.accent, height = 6, label = 'Progresso' }: { value: number; color?: string; height?: number; label?: string }) {
  const progress = useTween(Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0);
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{min:0,max:100,now:Math.round(100*Math.max(0, Math.min(1,value || 0)))}} style={{ height, backgroundColor: colors.surface3, borderRadius: height, overflow: 'hidden' }}>
      <Animated.View style={{ height, width: progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }), backgroundColor: color, borderRadius: height }} />
    </View>
  );
}
export function Field({ value, onChangeText, placeholder, keyboardType, secure, multiline, autoFocus, label, onSubmit, words, maxLength, autoComplete }: {
  value: string; onChangeText: (t: string) => void; placeholder?: string; keyboardType?: 'default' | 'numeric' | 'email-address' | 'decimal-pad';
  autoComplete?: React.ComponentProps<typeof TextInput>['autoComplete'];
  secure?: boolean; multiline?: boolean; autoFocus?: boolean; label?: string; onSubmit?: () => void; words?: boolean; maxLength?: number;
}) {
  const [focus,setFocus]=useState(false);
  const [shown, setShown] = useState(false);
  return (<View>
    <TextInput autoComplete={autoComplete} autoCorrect={secure || keyboardType==='email-address'?false:undefined} onFocus={()=>setFocus(true)} onBlur={()=>setFocus(false)}
      accessibilityLabel={label ?? placeholder} value={value} onChangeText={onChangeText} placeholder={placeholder}
      placeholderTextColor={colors.textDim} keyboardType={keyboardType} secureTextEntry={secure && !shown} onSubmitEditing={onSubmit} multiline={multiline} maxLength={maxLength}
      autoFocus={autoFocus} autoCapitalize={words ? 'words' : 'none'}
      style={{ backgroundColor: colors.surface, borderColor: focus?colors.accentSoft:colors.borderStrong, borderWidth: 1, borderRadius: radius.lg, color: colors.text,
        fontFamily: font.regular, fontSize: 16, paddingLeft: 16, paddingRight: secure ? 52 : 16, paddingVertical: 14, minHeight: multiline ? 110 : 50, textAlignVertical: multiline ? 'top' : 'center',
}}
    />
    {secure ? <View style={{ position: 'absolute', right: 4, top: 3 }}><IconButton name={shown ? 'eye-off-outline' : 'eye-outline'} label={shown ? 'Esconder senha' : 'Mostrar senha'} color={colors.textMuted} onPress={() => setShown(!shown)} /></View> : null}
  </View>);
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
  const body = <>
    {left}
    <View style={{ flex: 1 }}>
      <Txt weight="medium">{title}</Txt>
      {subtitle ? <Muted size={13} num>{subtitle}</Muted> : null}
    </View>
    {right ?? (onPress ? <Icon name="chevron-forward" size={16} color={colors.textDim} /> : null)}
  </>;
  // Linha parada não é botão desabilitado: o leitor de tela diria que o botão dentro dela também está.
  if (!onPress) return <View style={s.item}>{body}</View>;
  return <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [s.item, pressed && { opacity: opacity.pressed }]}>{body}</Pressable>;
}

const s = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.card, padding: 16 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.border },
  round: { width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, backgroundColor: colors.surface },
  sheet: { width: '100%', maxWidth: 560, alignSelf: 'center', backgroundColor: colors.surface2, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, padding: 22, paddingBottom: 34, maxHeight: '88%' },
  grabber: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong, marginBottom: 18 },
});
