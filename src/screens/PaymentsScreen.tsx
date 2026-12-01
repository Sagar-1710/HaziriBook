import type { RouteProp } from '@react-navigation/native';
import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';

import { DateField } from '../components/DateField';
import { WorkerPicker } from '../components/WorkerPicker';
import { AppButton, Card, Chip, EmptyState, Field, Screen, SectionTitle } from '../components/ui';
import { useApp } from '../context/AppProvider';
import { startOfMonth, todayISO } from '../domain/date';
import { formatDate } from '../domain/format';
import { firstAttendanceDate, getWorkerSummary } from '../domain/summary';
import { useRefreshOnFocus } from '../hooks/useRefreshOnFocus';
import type { RootNavigation, RootStackParamList } from '../navigation/types';
import { addPayment, deletePayment, listPayments, totalPayments } from '../services/payments';
import { listWorkers } from '../services/workers';
import { type } from '../theme/theme';
import type { Payment, Worker } from '../types';

type Preset = 'month' | 'all';

export default function PaymentsScreen() {
  const navigation = useNavigation<RootNavigation>();
  const route = useRoute<RouteProp<RootStackParamList, 'Payments'>>();
  const { t, money, colors, months, amountFromInput, settings } = useApp();

  const [workers, setWorkers] = useState<Worker[]>([]);
  const [workerId, setWorkerId] = useState<number | null>(route.params?.workerId ?? null);
  const [preset, setPreset] = useState<Preset>('month');
  const [from, setFrom] = useState(startOfMonth(todayISO()));
  const [to, setTo] = useState(todayISO());
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [history, setHistory] = useState<Payment[]>([]);
  const [total, setTotal] = useState(0);
  const [suggested, setSuggested] = useState(0);
  const [pendingNow, setPendingNow] = useState(0);
  const [breakdown, setBreakdown] = useState({ earned: 0, advances: 0, payments: 0 });

  useEffect(() => {
    navigation.setOptions({ title: t('paymentsTitle') });
  }, [navigation, t]);

  useEffect(() => {
    if (preset === 'month') {
      setFrom(startOfMonth(todayISO()));
      setTo(todayISO());
    } else if (workerId) {
      setFrom(firstAttendanceDate(workerId) ?? todayISO());
      setTo(todayISO());
    }
  }, [preset, workerId]);

  useRefreshOnFocus(() => {
    const list = listWorkers();
    setWorkers(list);
    const activeId = workerId ?? list[0]?.id ?? null;
    if (activeId !== workerId) {
      setWorkerId(activeId);
      return;
    }
    if (!activeId) {
      setHistory([]);
      setTotal(0);
      setSuggested(0);
      setPendingNow(0);
      return;
    }

    const rangeSummary = getWorkerSummary(activeId, { from, to });
    const allSummary = getWorkerSummary(activeId);
    const nextSuggested = Math.max(rangeSummary?.pending ?? 0, 0);
    setSuggested(nextSuggested);
    setAmount((current) => (current === '' ? String(nextSuggested || '') : current));
    setBreakdown({
      earned: rangeSummary?.earned ?? 0,
      advances: rangeSummary?.advances ?? 0,
      payments: rangeSummary?.payments ?? 0,
    });
    setPendingNow(allSummary?.pending ?? 0);
    setHistory(listPayments(activeId));
    setTotal(totalPayments(activeId));
  }, [workerId, from, to]);

  /** Recomputes the period suggestion and the all-time pending figure. */
  const refreshDerived = (id: number) => {
    const rangeSummary = getWorkerSummary(id, { from, to });
    setHistory(listPayments(id));
    setTotal(totalPayments(id));
    setSuggested(Math.max(rangeSummary?.pending ?? 0, 0));
    setBreakdown({
      earned: rangeSummary?.earned ?? 0,
      advances: rangeSummary?.advances ?? 0,
      payments: rangeSummary?.payments ?? 0,
    });
    setPendingNow(getWorkerSummary(id)?.pending ?? 0);
  };

  const save = () => {
    const value = amountFromInput(amount);
    if (!workerId || value <= 0) {
      Alert.alert(t('validationAmount'));
      return;
    }
    addPayment({
      worker_id: workerId,
      amount: value,
      date: todayISO(),
      period_from: from,
      period_to: to,
      note: note.trim() ? note.trim() : null,
    });
    setAmount('');
    setNote('');
    refreshDerived(workerId);
  };

  const remove = (payment: Payment) => {
    Alert.alert(t('delete'), t('deleteConfirm'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('delete'),
        style: 'destructive',
        onPress: () => {
          deletePayment(payment.id);
          if (workerId) refreshDerived(workerId);
        },
      },
    ]);
  };

  if (workers.length === 0) {
    return (
      <Screen>
        <EmptyState
          title={t('workersEmptyTitle')}
          body={t('workersEmptyBody')}
          actionLabel={t('workersAdd')}
          onAction={() => navigation.navigate('WorkerForm', {})}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <WorkerPicker label={t('paymentsFor')} workers={workers} value={workerId} onChange={setWorkerId} />

      <Card>
        <SectionTitle>{t('paymentsPeriod')}</SectionTitle>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label={t('paymentsThisMonth')} active={preset === 'month'} onPress={() => setPreset('month')} />
          <Chip label={t('paymentsAllTime')} active={preset === 'all'} onPress={() => setPreset('all')} />
        </View>
        <DateField label={t('from')} value={from} onChange={setFrom} />
        <DateField label={t('to')} value={to} onChange={setTo} />

        <View style={{ height: 1, backgroundColor: colors.border }} />
        <Text style={{ fontSize: type.small, color: colors.muted }}>
          {t('paymentsBreakdown', {
            earned: money(breakdown.earned),
            advances: money(breakdown.advances),
            paid: money(breakdown.payments),
          })}
        </Text>
        <Text style={{ fontSize: type.small, color: colors.accentDeep, fontWeight: '700' }}>
          {t('paymentsSuggested')}: {money(suggested)}
        </Text>
        <Text style={{ fontSize: type.small, color: colors.muted }}>
          {t('paymentsPendingNow', { amount: money(pendingNow) })}
        </Text>
      </Card>

      <Card>
        <Field
          label={t('paymentsAmount')}
          value={amount}
          onChangeText={setAmount}
          keyboardType="numeric"
          prefix={settings.currency}
          placeholder="0"
        />
        <Field label={t('note')} value={note} onChangeText={setNote} multiline />
        <AppButton label={t('paymentsPay')} variant="success" onPress={save} />
      </Card>

      <Card>
        <SectionTitle>{t('paymentsTotal')}</SectionTitle>
        <Text style={{ fontSize: type.h1, fontWeight: '800', color: colors.ink }}>{money(total)}</Text>
      </Card>

      <SectionTitle>{t('paymentsHistory')}</SectionTitle>

      {history.length === 0 ? (
        <EmptyState title={t('paymentsEmptyTitle')} body={t('paymentsEmptyBody')} />
      ) : (
        history.map((payment) => (
          <Card key={payment.id} style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: type.h3, fontWeight: '800', color: colors.success }}>
                {money(payment.amount)}
              </Text>
              <Text style={{ fontSize: type.small, color: colors.muted }}>{formatDate(payment.date, months)}</Text>
            </View>
            {payment.period_from && payment.period_to ? (
              <Text style={{ fontSize: type.small, color: colors.muted }}>
                {t('paymentsPaidFor', {
                  from: formatDate(payment.period_from, months),
                  to: formatDate(payment.period_to, months),
                })}
              </Text>
            ) : null}
            {payment.note ? (
              <Text style={{ fontSize: type.small, color: colors.muted }}>{payment.note}</Text>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('delete')}
              onPress={() => remove(payment)}
              style={{ alignSelf: 'flex-end', paddingHorizontal: 8, minHeight: 40, justifyContent: 'center' }}
            >
              <Text style={{ fontSize: type.small, fontWeight: '700', color: colors.danger }}>{t('delete')}</Text>
            </Pressable>
          </Card>
        ))
      )}
    </Screen>
  );
}
