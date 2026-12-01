import React, { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

import { useApp } from '../context/AppProvider';
import { monthKeyOf } from '../domain/date';
import { formatDateLong } from '../domain/format';
import { type, radius } from '../theme/theme';
import { AppIcon } from './AppIcon';
import { MonthCalendar } from './Calendar';
import { AppButton } from './ui';

export function DateField({
  label,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (iso: string) => void;
  disabled?: boolean;
}) {
  const { colors, months, t } = useApp();
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(monthKeyOf(value));

  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: type.small, fontWeight: '600', color: colors.muted }}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}`}
        disabled={disabled}
        onPress={() => {
          setMonth(monthKeyOf(value));
          setOpen(true);
        }}
        style={{
          minHeight: 56,
          borderRadius: radius.button,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.card,
          paddingHorizontal: 14,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          opacity: disabled ? 0.5 : 1,
        }}
      >
        <Text style={{ fontSize: type.body, color: colors.ink, fontWeight: '600' }}>{formatDateLong(value, months)}</Text>
        <AppIcon name="calendar" size={20} color={colors.accentDeep} accent={colors.accent} />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', padding: 16 }}>
          <View style={{ backgroundColor: colors.card, borderRadius: radius.card, padding: 16, gap: 12 }}>
            <MonthCalendar
              monthKey={month}
              onChangeMonth={setMonth}
              selected={value}
              onSelect={(iso) => {
                onChange(iso);
                setOpen(false);
              }}
            />
            <AppButton label={t('close')} variant="ghost" onPress={() => setOpen(false)} />
          </View>
        </View>
      </Modal>
    </View>
  );
}
