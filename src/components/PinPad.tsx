import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useApp } from '../context/AppProvider';
import { radius, type } from '../theme/theme';
import { AppIcon } from './AppIcon';
import { IconBadge } from './ui';

type Props = {
  title: string;
  subtitle?: string;
  error?: string | null;
  /** Return false to clear the entry and show the error. */
  onSubmit: (pin: string) => boolean;
};

export function PinPad({ title, subtitle, error, onSubmit }: Props) {
  const { colors } = useApp();
  const [value, setValue] = useState('');

  const press = (digit: string) => {
    if (value.length >= 4) return;
    const next = value + digit;
    setValue(next);
    if (next.length === 4) {
      const accepted = onSubmit(next);
      if (!accepted) setValue('');
    }
  };

  const backspace = () => setValue((current) => current.slice(0, -1));

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: 'center', padding: 24, gap: 20 }}>
      <View style={{ alignItems: 'center', gap: 10 }}>
        <IconBadge icon="hardhat" size={56} tone="accent" />
        <Text style={{ fontSize: type.h2, fontWeight: '800', color: colors.ink, textAlign: 'center' }}>{title}</Text>
        {subtitle ? (
          <Text style={{ fontSize: type.body, color: colors.muted, textAlign: 'center' }}>{subtitle}</Text>
        ) : null}
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 14 }}>
        {[0, 1, 2, 3].map((index) => (
          <View
            key={index}
            style={{
              width: 18,
              height: 18,
              borderRadius: 9,
              backgroundColor: index < value.length ? colors.accent : colors.cardAlt,
              borderWidth: 1,
              borderColor: index < value.length ? colors.accentDeep : colors.border,
            }}
          />
        ))}
      </View>

      {error ? (
        <Text style={{ color: colors.danger, fontSize: type.body, textAlign: 'center', fontWeight: '600' }}>{error}</Text>
      ) : (
        <View style={{ height: 24 }} />
      )}

      <View style={{ gap: 10 }}>
        {[
          ['1', '2', '3'],
          ['4', '5', '6'],
          ['7', '8', '9'],
        ].map((row) => (
          <View key={row.join()} style={{ flexDirection: 'row', gap: 10 }}>
            {row.map((digit) => (
              <KeyButton key={digit} label={digit} onPress={() => press(digit)} />
            ))}
          </View>
        ))}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }} />
          <KeyButton label="0" onPress={() => press('0')} />
          <KeyButton label="Backspace" icon onPress={backspace} muted />
        </View>
      </View>
    </View>
  );
}

function KeyButton({
  label,
  onPress,
  muted = false,
  icon = false,
}: {
  label: string;
  onPress: () => void;
  muted?: boolean;
  icon?: boolean;
}) {
  const { colors } = useApp();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 64,
        borderRadius: radius.button,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: muted ? 'transparent' : colors.card,
        borderWidth: muted ? 0 : 1,
        borderColor: colors.border,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      {icon ? (
        <AppIcon name="backspace" size={24} color={colors.ink} accent={colors.accent} />
      ) : (
        <Text style={{ fontSize: type.h2, fontWeight: '700', color: colors.ink }}>{label}</Text>
      )}
    </Pressable>
  );
}
