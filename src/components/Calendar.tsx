import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { useApp } from '../context/AppProvider';
import { addMonths, daysInMonth, monthKeyOf, parseISO, todayISO, weekdayIndexMondayFirst } from '../domain/date';
import { formatMonth } from '../domain/format';
import type { AttendanceStatus } from '../types';
import { radius, type } from '../theme/theme';
import { AppIcon } from './AppIcon';

type Props = {
  monthKey: string;
  onChangeMonth: (monthKey: string) => void;
  marks?: Record<string, AttendanceStatus>;
  selected?: string;
  onSelect?: (iso: string) => void;
  /** Latest selectable date (`YYYY-MM-DD`). Later dates render disabled. */
  maxIso?: string;
};

export function MonthCalendar({ monthKey, onChangeMonth, marks = {}, selected, onSelect, maxIso }: Props) {
  const { colors, months, weekdays, t } = useApp();
  const total = daysInMonth(monthKey);
  const firstIso = `${monthKey}-01`;
  const leading = weekdayIndexMondayFirst(firstIso);
  const today = todayISO();
  const nextMonth = addMonths(monthKey, 1);
  const canGoNextMonth = !maxIso || nextMonth <= monthKeyOf(maxIso);

  const cells: Array<string | null> = [
    ...Array.from({ length: leading }, () => null),
    ...Array.from({ length: total }, (_, index) => `${monthKey}-${String(index + 1).padStart(2, '0')}`),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const statusColor = (status?: AttendanceStatus) => {
    if (status === 'present') return colors.successSoft;
    if (status === 'half_day') return colors.warnSoft;
    if (status === 'absent') return colors.dangerSoft;
    return 'transparent';
  };
  const statusInk = (status?: AttendanceStatus) => {
    if (status === 'present') return colors.success;
    if (status === 'half_day') return colors.warn;
    if (status === 'absent') return colors.danger;
    return colors.ink;
  };

  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous month"
          onPress={() => onChangeMonth(addMonths(monthKey, -1))}
          style={{ paddingHorizontal: 16, paddingVertical: 8, minHeight: 44, justifyContent: 'center' }}
        >
          <AppIcon name="chevronLeft" size={20} color={colors.ink} accent={colors.accent} />
        </Pressable>
        <Text style={{ fontSize: type.body, fontWeight: '700', color: colors.ink }}>
          {formatMonth(monthKey, months)}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next month"
          accessibilityState={{ disabled: !canGoNextMonth }}
          disabled={!canGoNextMonth}
          onPress={() => onChangeMonth(nextMonth)}
          style={{
            paddingHorizontal: 16,
            paddingVertical: 8,
            minHeight: 44,
            justifyContent: 'center',
            opacity: canGoNextMonth ? 1 : 0.3,
          }}
        >
          <AppIcon name="chevronRight" size={20} color={colors.ink} accent={colors.accent} />
        </Pressable>
      </View>

      <View style={{ flexDirection: 'row' }}>
        {weekdays.map((day) => (
          <View key={day} style={{ flex: 1, alignItems: 'center', paddingVertical: 4 }}>
            <Text style={{ fontSize: type.tiny, color: colors.muted, fontWeight: '600' }}>{day.slice(0, 2)}</Text>
          </View>
        ))}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {cells.map((iso, index) => {
          if (!iso) return <View key={`empty-${index}`} style={{ width: `${100 / 7}%`, padding: 2 }} />;
          const status = marks[iso];
          const isSelected = selected === iso;
          const isFuture = maxIso ? iso > maxIso : false;
          const isSelectable = Boolean(onSelect) && !isFuture;
          return (
            <View key={iso} style={{ width: `${100 / 7}%`, padding: 2 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={iso}
                accessibilityState={{ selected: isSelected, disabled: !isSelectable }}
                disabled={!isSelectable}
                onPress={() => {
                  if (isSelectable) onSelect?.(iso);
                }}
                style={{
                  aspectRatio: 1,
                  borderRadius: radius.button,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: statusColor(status),
                  borderWidth: isSelected ? 2 : iso === today ? 1.5 : 0,
                  borderColor: isSelected ? colors.accentDeep : colors.accent,
                  opacity: isFuture ? 0.3 : 1,
                }}
              >
                <Text
                  style={{
                    fontSize: type.small,
                    fontWeight: iso === today || status ? '800' : '500',
                    color: statusInk(status),
                  }}
                >
                  {parseISO(iso).getDate()}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>

      <View style={{ flexDirection: 'row', gap: 14, flexWrap: 'wrap' }}>
        <LegendItem color={colors.success} label={t('homePresent')} />
        <LegendItem color={colors.warn} label={t('homeHalfDay')} />
        <LegendItem color={colors.danger} label={t('homeAbsent')} />
      </View>
    </View>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  const { colors } = useApp();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
      <Text style={{ fontSize: type.tiny, color: colors.muted }}>{label}</Text>
    </View>
  );
}
