import { useNavigation } from '@react-navigation/native';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

import { MonthCalendar } from '../components/Calendar';
import { AppIcon } from '../components/AppIcon';
import { AppButton, Card, Chip, EmptyState, Progress, Screen } from '../components/ui';
import { useApp } from '../context/AppProvider';
import { addDays, monthKeyOf, todayISO } from '../domain/date';
import { formatDateLong } from '../domain/format';
import { useRefreshOnFocus } from '../hooks/useRefreshOnFocus';
import type { AppNavigation } from '../navigation/types';
import { countByStatus, getAttendanceForDate, getMarkedCount, setAttendance } from '../services/attendance';
import { listSites } from '../services/sites';
import { listWorkers } from '../services/workers';
import { radius, type } from '../theme/theme';
import type { AttendanceStatus, Site, Worker } from '../types';

export default function AttendanceScreen() {
  const navigation = useNavigation<AppNavigation>();
  const { t, money, colors, months } = useApp();

  const [date, setDate] = useState(todayISO());
  const [calendarMonth, setCalendarMonth] = useState(monthKeyOf(todayISO()));
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [marks, setMarks] = useState<Record<number, AttendanceStatus>>({});
  const [daySites, setDaySites] = useState<Record<number, number | null>>({});
  const [marked, setMarked] = useState(0);
  const [saved, setSaved] = useState(false);

  const load = () => {
    setWorkers(listWorkers({ activeOnly: true }));
    setSites(listSites());
    const rows = getAttendanceForDate(date);
    const nextMarks: Record<number, AttendanceStatus> = {};
    const nextSites: Record<number, number | null> = {};
    for (const row of rows) {
      nextMarks[row.worker_id] = row.status;
      nextSites[row.worker_id] = row.site_id;
    }
    setMarks(nextMarks);
    setDaySites(nextSites);
    setMarked(getMarkedCount(date));
  };

  useRefreshOnFocus(load, [date]);

  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 1800);
    return () => clearTimeout(timer);
  }, [saved]);

  const today = todayISO();
  const isToday = date === today;

  const mark = (workerId: number, status: AttendanceStatus) => {
    if (date > today) return;
    // The site is chosen per worker, per day: people move between sites.
    setAttendance({ worker_id: workerId, date, status, site_id: daySites[workerId] ?? null });
    load();
    setSaved(true);
  };

  /** Picking a site after the day is already marked only moves the site. */
  const chooseSite = (workerId: number, siteId: number | null) => {
    setDaySites((current) => ({ ...current, [workerId]: siteId }));
    const status = marks[workerId];
    if (!status || date > today) return;
    setAttendance({ worker_id: workerId, date, status, site_id: siteId });
    setSaved(true);
  };

  const counts = countByStatus(date);

  if (workers.length === 0) {
    return (
      <Screen>
        <EmptyState
          title={t('attendanceEmptyTitle')}
          body={t('attendanceEmptyBody')}
          actionLabel={t('workersAdd')}
          onAction={() => navigation.navigate('WorkerForm', {})}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('date')}
            onPress={() => setDate(addDays(date, -1))}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: colors.cardAlt,
              borderWidth: 1,
              borderColor: colors.border,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AppIcon name="chevronLeft" size={20} color={colors.ink} accent={colors.accent} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setCalendarMonth(monthKeyOf(date));
              setCalendarOpen(true);
            }}
            style={{ alignItems: 'center', flex: 1 }}
          >
            <Text style={{ fontSize: type.h3, fontWeight: '800', color: colors.ink, textAlign: 'center' }}>
              {formatDateLong(date, months)}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3 }}>
              <AppIcon name="calendar" size={14} color={colors.accentDeep} accent={colors.accent} />
              <Text style={{ fontSize: type.tiny, color: colors.accentDeep, fontWeight: '700' }}>
                {t('attendancePickDate')}
              </Text>
            </View>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('date')}
            accessibilityState={{ disabled: isToday }}
            disabled={isToday}
            onPress={() => setDate((current) => (current < todayISO() ? addDays(current, 1) : current))}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: colors.cardAlt,
              borderWidth: 1,
              borderColor: colors.border,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: isToday ? 0.35 : 1,
            }}
          >
            <AppIcon name="chevronRight" size={20} color={colors.ink} accent={colors.accent} />
          </Pressable>
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          {!isToday ? <Chip label={t('today')} active={false} onPress={() => setDate(todayISO())} /> : null}
          <View style={{ flex: 1 }} />
          <Text style={{ fontSize: type.small, color: colors.muted, alignSelf: 'center' }}>
            {t('attendanceMarked', { n: marked })}
          </Text>
        </View>

        <Progress value={workers.length === 0 ? 0 : marked / workers.length} />

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <CountPill label={t('homePresent')} value={counts.present} color={colors.success} soft={colors.successSoft} />
          <CountPill label={t('homeHalfDay')} value={counts.half_day} color={colors.warn} soft={colors.warnSoft} />
          <CountPill label={t('homeAbsent')} value={counts.absent} color={colors.danger} soft={colors.dangerSoft} />
        </View>

        {saved ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <AppIcon name="check" size={16} color={colors.success} accent={colors.accent} />
            <Text style={{ fontSize: type.small, color: colors.success, fontWeight: '700' }}>
              {t('attendanceSaved')}
            </Text>
          </View>
        ) : null}
      </Card>

      {workers.map((worker) => {
        const status = marks[worker.id];
        const statusColor =
          status === 'present'
            ? colors.success
            : status === 'half_day'
              ? colors.warn
              : status === 'absent'
                ? colors.danger
                : colors.border;
        return (
          <Card key={worker.id} style={{ gap: 12, borderLeftWidth: 4, borderLeftColor: statusColor }}>
            <Pressable
              accessibilityRole="button"
              onPress={() => navigation.navigate('WorkerDetail', { workerId: worker.id })}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
            >
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: colors.accentSoft,
                  borderWidth: 1,
                  borderColor: colors.accent,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontSize: type.body, fontWeight: '800', color: colors.accentDeep }}>
                  {worker.name.slice(0, 1).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: type.h3, fontWeight: '700', color: colors.ink }}>{worker.name}</Text>
                <Text style={{ fontSize: type.small, color: colors.muted }}>
                  {t('workersRate', { amount: money(worker.daily_rate) })}
                </Text>
              </View>
            </Pressable>

            {sites.length > 0 ? (
              <View style={{ gap: 6 }}>
                <Text style={{ fontSize: type.tiny, fontWeight: '700', color: colors.muted, letterSpacing: 0.6 }}>
                  {t('attendanceSite')}
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {sites.map((site) => (
                    <Chip
                      key={site.id}
                      label={site.name}
                      active={daySites[worker.id] === site.id}
                      onPress={() => chooseSite(worker.id, site.id)}
                    />
                  ))}
                  <Chip
                    label={t('attendanceNoSite')}
                    active={!daySites[worker.id]}
                    onPress={() => chooseSite(worker.id, null)}
                  />
                </View>
              </View>
            ) : null}

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <StatusButton
                label={t('homePresent')}
                active={status === 'present'}
                tone="success"
                onPress={() => mark(worker.id, 'present')}
              />
              <StatusButton
                label={t('homeHalfDay')}
                active={status === 'half_day'}
                tone="warn"
                onPress={() => mark(worker.id, 'half_day')}
              />
              <StatusButton
                label={t('homeAbsent')}
                active={status === 'absent'}
                tone="danger"
                onPress={() => mark(worker.id, 'absent')}
              />
            </View>
          </Card>
        );
      })}

      <Modal visible={calendarOpen} transparent animationType="fade" onRequestClose={() => setCalendarOpen(false)}>
        <View style={{ flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', padding: 16 }}>
          <View style={{ backgroundColor: colors.card, borderRadius: radius.card, padding: 16, gap: 12 }}>
            <MonthCalendar
              monthKey={calendarMonth}
              onChangeMonth={setCalendarMonth}
              selected={date}
              maxIso={today}
              onSelect={(iso) => {
                setDate(iso);
                setCalendarOpen(false);
              }}
            />
            <AppButton label={t('close')} variant="ghost" onPress={() => setCalendarOpen(false)} />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

function StatusButton({
  label,
  active,
  tone,
  onPress,
}: {
  label: string;
  active: boolean;
  tone: 'success' | 'warn' | 'danger';
  onPress: () => void;
}) {
  const { colors, isDark } = useApp();
  const color = tone === 'success' ? colors.success : tone === 'warn' ? colors.warn : colors.danger;
  const soft = tone === 'success' ? colors.successSoft : tone === 'warn' ? colors.warnSoft : colors.dangerSoft;
  const activeText = isDark ? '#111215' : '#FFFFFF';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 52,
        borderRadius: radius.button,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: active ? color : soft,
        borderWidth: 1,
        borderColor: active ? color : 'transparent',
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <Text style={{ fontSize: type.small, fontWeight: '800', color: active ? activeText : color }}>{label}</Text>
    </Pressable>
  );
}

function CountPill({
  label,
  value,
  color,
  soft,
}: {
  label: string;
  value: number;
  color: string;
  soft: string;
}) {
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        paddingVertical: 8,
        borderRadius: radius.button,
        backgroundColor: soft,
      }}
    >
      <Text style={{ fontSize: type.h3, fontWeight: '800', color }}>{value}</Text>
      <Text style={{ fontSize: type.tiny, color, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}
