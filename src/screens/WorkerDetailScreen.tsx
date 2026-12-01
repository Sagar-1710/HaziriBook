import type { RouteProp } from '@react-navigation/native';
import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useState } from 'react';
import { Alert, Image, Linking, Pressable, Text, View } from 'react-native';

import { MonthCalendar } from '../components/Calendar';
import { AppIcon } from '../components/AppIcon';
import { AppButton, Card, KeyValue, Screen, SectionTitle } from '../components/ui';
import { useApp } from '../context/AppProvider';
import { endOfMonth, monthKeyOf, startOfMonth, todayISO } from '../domain/date';
import { getWorkerSummary } from '../domain/summary';
import { useRefreshOnFocus } from '../hooks/useRefreshOnFocus';
import type { RootNavigation, RootStackParamList } from '../navigation/types';
import { getAttendanceForWorker } from '../services/attendance';
import { deleteWorker, getWorker, setWorkerActive } from '../services/workers';
import { radius, type } from '../theme/theme';
import type { AttendanceStatus, Worker, WorkerSummary } from '../types';

export default function WorkerDetailScreen() {
  const navigation = useNavigation<RootNavigation>();
  const route = useRoute<RouteProp<RootStackParamList, 'WorkerDetail'>>();
  const workerId = route.params.workerId;
  const { t, money, colors } = useApp();

  const [worker, setWorker] = useState<Worker | null>(null);
  const [allTime, setAllTime] = useState<WorkerSummary | null>(null);
  const [monthSummary, setMonthSummary] = useState<WorkerSummary | null>(null);
  const [month, setMonth] = useState(monthKeyOf(todayISO()));
  const [marks, setMarks] = useState<Record<string, AttendanceStatus>>({});

  useRefreshOnFocus(() => {
    const found = getWorker(workerId);
    setWorker(found);
    if (!found) return;
    navigation.setOptions({ title: found.name });
    setAllTime(getWorkerSummary(workerId));

    const from = startOfMonth(`${month}-01`);
    const to = endOfMonth(`${month}-01`);
    setMonthSummary(getWorkerSummary(workerId, { from, to }));

    const rows = getAttendanceForWorker(workerId, from, to);
    const next: Record<string, AttendanceStatus> = {};
    for (const row of rows) next[row.date] = row.status;
    setMarks(next);
  }, [workerId, month]);

  if (!worker) {
    return (
      <Screen>
        <Text style={{ color: colors.muted }}>{t('workersEmptyBody')}</Text>
      </Screen>
    );
  }

  const call = () => {
    if (!worker.phone) return;
    Linking.openURL(`tel:${worker.phone}`).catch(() => undefined);
  };

  const toggleActive = () => {
    setWorkerActive(worker.id, worker.is_active ? false : true);
    const updated = getWorker(worker.id);
    setWorker(updated);
  };

  const remove = () => {
    Alert.alert(t('workerDeleteTitle'), `${t('workerDeleteBody')}\n\n${t('deleteConfirm')}`, [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('delete'),
        style: 'destructive',
        onPress: () => {
          deleteWorker(worker.id);
          navigation.goBack();
        },
      },
    ]);
  };

  return (
    <Screen>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {worker.photo_uri ? (
          <Image source={{ uri: worker.photo_uri }} style={{ width: 64, height: 64, borderRadius: 32 }} />
        ) : (
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              backgroundColor: colors.accentSoft,
              borderWidth: 1,
              borderColor: colors.accent,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: type.h2, fontWeight: '800', color: colors.accentDeep }}>
              {worker.name.slice(0, 1).toUpperCase()}
            </Text>
          </View>
        )}
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontSize: type.h3, fontWeight: '800', color: colors.ink }}>{worker.name}</Text>
          <Text style={{ fontSize: type.small, color: colors.muted }}>
            {t('workersRate', { amount: money(worker.daily_rate) })}
          </Text>
          <Text style={{ fontSize: type.small, color: worker.is_active ? colors.success : colors.muted }}>
            {worker.is_active ? t('workersActive') : t('workersInactive')}
          </Text>
        </View>
        {worker.phone ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('workerCall')}
            onPress={call}
            style={{
              width: 52,
              height: 52,
              borderRadius: 26,
              backgroundColor: colors.successSoft,
              borderWidth: 1,
              borderColor: colors.border,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AppIcon name="phone" size={22} color={colors.success} accent={colors.accent} />
          </Pressable>
        ) : null}
      </Card>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <AppButton
          label={t('workerPayNow')}
          variant="success"
          onPress={() => navigation.navigate('Payments', { workerId: worker.id })}
          style={{ flex: 1 }}
        />
        <AppButton
          label={t('workerGiveAdvance')}
          variant="soft"
          onPress={() => navigation.navigate('Advances', { workerId: worker.id })}
          style={{ flex: 1 }}
        />
      </View>

      <Card>
        <SectionTitle>{t('workerAllTime')}</SectionTitle>
        <KeyValue label={t('workerPresentDays')} value={String(allTime?.presentDays ?? 0)} />
        <KeyValue label={t('workerHalfDays')} value={String(allTime?.halfDays ?? 0)} />
        <KeyValue label={t('workerEarned')} value={money(allTime?.earned ?? 0)} />
        <KeyValue label={t('workerAdvances')} value={money(allTime?.advances ?? 0)} />
        <KeyValue label={t('workerPayments')} value={money(allTime?.payments ?? 0)} />
        <View style={{ height: 1, backgroundColor: colors.border }} />
        <KeyValue label={t('workerPending')} value={money(allTime?.pending ?? 0)} strong />
      </Card>

      <Card>
        <SectionTitle>{t('workerAttendance')}</SectionTitle>
        <MonthCalendar monthKey={month} onChangeMonth={setMonth} marks={marks} />
        <SectionTitle>{t('workerMonthSummary')}</SectionTitle>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <SmallStat label={t('workerPresentDays')} value={String(monthSummary?.presentDays ?? 0)} />
          <SmallStat label={t('workerHalfDays')} value={String(monthSummary?.halfDays ?? 0)} />
          <SmallStat label={t('workerEarned')} value={money(monthSummary?.earned ?? 0)} />
        </View>
      </Card>

      <AppButton
        label={worker.is_active ? t('workersDeactivate') : t('workersActivate')}
        variant="ghost"
        onPress={toggleActive}
      />
      <AppButton label={t('edit')} variant="ghost" onPress={() => navigation.navigate('WorkerForm', { workerId })} />
      <AppButton label={t('delete')} variant="danger" onPress={remove} />
    </Screen>
  );
}

function SmallStat({ label, value }: { label: string; value: string }) {
  const { colors } = useApp();
  return (
    <View
      style={{
        flex: 1,
        padding: 10,
        borderRadius: radius.button,
        backgroundColor: colors.cardAlt,
        gap: 2,
      }}
    >
      <Text style={{ fontSize: type.body, fontWeight: '800', color: colors.ink }}>{value}</Text>
      <Text style={{ fontSize: type.tiny, color: colors.muted }}>{label}</Text>
    </View>
  );
}
