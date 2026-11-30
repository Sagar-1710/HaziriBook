import React from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '../context/AppProvider';
import { radius, type } from '../theme/theme';

// ---------------------------------------------------------------- screen

export function Screen({
  children,
  scroll = true,
  style,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useApp();
  const content = <View style={[{ paddingHorizontal: 16, paddingTop: 10, gap: 14 }, style]}>{children}</View>;

  if (!scroll) {
    return <View style={{ flex: 1, backgroundColor: colors.bg }}>{content}</View>;
  }
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ paddingBottom: 36 }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {content}
    </ScrollView>
  );
}

// ---------------------------------------------------------------- card

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors, isDark } = useApp();
  return (
    <View
      style={[
        {
          backgroundColor: colors.card,
          borderRadius: radius.card,
          borderWidth: 1,
          borderColor: colors.border,
          padding: 16,
          gap: 10,
          shadowColor: colors.shadow,
          shadowOpacity: isDark ? 0.4 : 0.07,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 4 },
          elevation: 2,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function SectionTitle({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  const { colors } = useApp();
  return (
    <Text style={[{ fontSize: type.tiny, fontWeight: '800', color: colors.muted, letterSpacing: 1 }, style]}>
      {typeof children === 'string' ? children.toUpperCase() : children}
    </Text>
  );
}

/** Small rounded icon square used next to section titles and in the sheet. */
export function IconBadge({
  icon,
  size = 36,
  tone = 'primary',
}: {
  icon: string;
  size?: number;
  tone?: 'primary' | 'success' | 'warn' | 'danger' | 'accent';
}) {
  const { colors } = useApp();
  const soft =
    tone === 'success'
      ? colors.successSoft
      : tone === 'warn'
        ? colors.warnSoft
        : tone === 'danger'
          ? colors.dangerSoft
          : tone === 'accent'
            ? colors.accentSoft
            : colors.primarySoft;

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 3,
        backgroundColor: soft,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ fontSize: size * 0.48 }}>{icon}</Text>
    </View>
  );
}

/** Thin progress bar; `onPrimary` is for use on the coloured hero card. */
export function Progress({ value, tone = 'primary' }: { value: number; tone?: 'primary' | 'onPrimary' }) {
  const { colors } = useApp();
  const ratio = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
  return (
    <View
      style={{
        height: 8,
        borderRadius: radius.pill,
        backgroundColor: tone === 'onPrimary' ? 'rgba(255,255,255,0.25)' : colors.cardAlt,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          width: `${Math.round(ratio * 100)}%`,
          height: '100%',
          borderRadius: radius.pill,
          backgroundColor: tone === 'onPrimary' ? '#FFFFFF' : colors.primary,
        }}
      />
    </View>
  );
}

// ---------------------------------------------------------------- button

export type ButtonVariant = 'primary' | 'success' | 'ghost' | 'soft' | 'danger';

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  style,
  textStyle,
}: {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}) {
  const { colors } = useApp();

  const background =
    variant === 'primary'
      ? colors.primary
      : variant === 'success'
        ? colors.success
        : variant === 'soft'
          ? colors.primarySoft
          : variant === 'danger'
            ? colors.dangerSoft
            : colors.card;

  const textColor =
    variant === 'primary' || variant === 'success'
      ? '#FFFFFF'
      : variant === 'danger'
        ? colors.danger
        : variant === 'soft'
          ? colors.primary
          : colors.ink;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        {
          minHeight: 56,
          borderRadius: radius.button,
          paddingHorizontal: 18,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: background,
          borderWidth: variant === 'ghost' ? 1 : 0,
          borderColor: colors.border,
          opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.99 : 1 }],
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text style={[{ fontSize: type.body, fontWeight: '700', color: textColor, textAlign: 'center' }, textStyle]}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

// ---------------------------------------------------------------- switch

export function AppSwitch({ value, onValueChange }: { value: boolean; onValueChange: (next: boolean) => void }) {
  const { colors } = useApp();
  return (
    <Switch
      value={value}
      onValueChange={onValueChange}
      trackColor={{ false: colors.cardAlt, true: colors.primary }}
      thumbColor="#FFFFFF"
      ios_backgroundColor={colors.cardAlt}
    />
  );
}

// ---------------------------------------------------------------- chip

export function Chip({
  label,
  active,
  onPress,
  tone = 'primary',
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  tone?: 'primary' | 'success' | 'danger' | 'warn' | 'accent';
}) {
  const { colors } = useApp();
  const activeColor =
    tone === 'success'
      ? colors.success
      : tone === 'danger'
        ? colors.danger
        : tone === 'warn'
          ? colors.warn
          : tone === 'accent'
            ? colors.accent
            : colors.primary;
  const activeSoft =
    tone === 'success'
      ? colors.successSoft
      : tone === 'danger'
        ? colors.dangerSoft
        : tone === 'warn'
          ? colors.warnSoft
          : tone === 'accent'
            ? colors.accentSoft
            : colors.primarySoft;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => ({
        paddingHorizontal: 14,
        minHeight: 42,
        justifyContent: 'center',
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: active ? activeColor : colors.border,
        backgroundColor: active ? activeSoft : colors.card,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <Text style={{ fontSize: type.small, fontWeight: '700', color: active ? activeColor : colors.muted }}>{label}</Text>
    </Pressable>
  );
}

// ---------------------------------------------------------------- form field

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  multiline = false,
  prefix,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'phone-pad' | 'numeric' | 'decimal-pad';
  multiline?: boolean;
  prefix?: string;
}) {
  const { colors } = useApp();
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: type.tiny, fontWeight: '700', color: colors.muted, letterSpacing: 0.6 }}>
        {label.toUpperCase()}
      </Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: colors.cardAlt,
          borderRadius: radius.button,
          borderWidth: 1,
          borderColor: colors.border,
          paddingHorizontal: 14,
          minHeight: 56,
        }}
      >
        {prefix ? <Text style={{ fontSize: type.h3, color: colors.ink, marginRight: 6 }}>{prefix}</Text> : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          keyboardType={keyboardType}
          multiline={multiline}
          accessibilityLabel={label}
          style={{
            flex: 1,
            fontSize: type.body,
            color: colors.ink,
            paddingVertical: 12,
            minHeight: multiline ? 88 : undefined,
            textAlignVertical: multiline ? 'top' : 'center',
          }}
        />
      </View>
    </View>
  );
}

// ---------------------------------------------------------------- empty state

export function EmptyState({
  title,
  body,
  actionLabel,
  onAction,
}: {
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { colors } = useApp();
  return (
    <Card style={{ alignItems: 'center', paddingVertical: 28, gap: 10 }}>
      <IconBadge icon="📭" size={58} />
      <Text style={{ fontSize: type.h3, fontWeight: '700', color: colors.ink, textAlign: 'center' }}>{title}</Text>
      <Text style={{ fontSize: type.small, color: colors.muted, textAlign: 'center' }}>{body}</Text>
      {actionLabel && onAction ? (
        <AppButton label={actionLabel} onPress={onAction} style={{ marginTop: 8, alignSelf: 'stretch' }} />
      ) : null}
    </Card>
  );
}

// ---------------------------------------------------------------- rows

export function StatTile({
  label,
  value,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  tone?: 'neutral' | 'success' | 'danger' | 'warn' | 'primary' | 'accent';
}) {
  const { colors } = useApp();
  const color =
    tone === 'success'
      ? colors.success
      : tone === 'danger'
        ? colors.danger
        : tone === 'warn'
          ? colors.warn
          : tone === 'primary'
            ? colors.primary
            : tone === 'accent'
              ? colors.accent
              : colors.ink;

  return (
    <View
      style={{
        flex: 1,
        minWidth: 96,
        padding: 12,
        borderRadius: radius.button,
        backgroundColor: colors.cardAlt,
        gap: 2,
      }}
    >
      <Text style={{ fontSize: type.h2, fontWeight: '800', color, letterSpacing: -0.3 }}>{value}</Text>
      <Text style={{ fontSize: type.tiny, color: colors.muted, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}

export function KeyValue({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  const { colors } = useApp();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
      <Text style={{ fontSize: type.body, color: colors.muted, flexShrink: 1 }}>{label}</Text>
      <Text
        style={{
          fontSize: type.body,
          fontWeight: strong ? '800' : '600',
          color: strong ? colors.primary : colors.ink,
        }}
      >
        {value}
      </Text>
    </View>
  );
}

// ---------------------------------------------------------------- sheet

/** Themed bottom sheet, so confirmations no longer appear as a plain white box. */
export function Sheet({
  visible,
  onClose,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const { colors, t } = useApp();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('close')}
          onPress={onClose}
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            backgroundColor: colors.overlay,
          }}
        />
        <View
          style={{
            backgroundColor: colors.card,
            borderTopLeftRadius: radius.sheet,
            borderTopRightRadius: radius.sheet,
            borderTopWidth: 1,
            borderColor: colors.border,
            paddingHorizontal: 20,
            paddingTop: 12,
            paddingBottom: 20 + insets.bottom,
            gap: 14,
          }}
        >
          <View
            style={{
              alignSelf: 'center',
              width: 44,
              height: 5,
              borderRadius: radius.pill,
              backgroundColor: colors.border,
              marginBottom: 4,
            }}
          />
          {children}
        </View>
      </View>
    </Modal>
  );
}
