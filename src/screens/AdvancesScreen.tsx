import type { RouteProp } from '@react-navigation/native';
import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';

import { DateField } from '../components/DateField';
import { WorkerPicker } from '../components/WorkerPicker';
import { AppButton, Card, EmptyState, Field, Screen, SectionTitle } from '../components/ui';
import { useApp } from '../context/AppProvider';
import { formatDate } from '../domain/format';
import { todayISO } from '../domain/date';
import { useRefreshOnFocus } from '../hooks/useRefreshOnFocus';
import type { RootNavigation, RootStackParamList } from '../navigation/types';
import { addAdvance, deleteAdvance, listAdvances, totalAdvances } from '../services/advances';
import { listWorkers } from '../services/workers';
import { type } from '../theme/theme';
import type { Advance, Worker } from '../types';

export default function AdvancesScreen() {
  const navigation = useNavigation<RootNavigation>();
  const route = useRoute<RouteProp<RootStackParamList, 'Advances'>>();
  const { t, money, colors, months, amountFromInput, settings } = useApp();

  const [workers, setWorkers] = useState<Worker[]>([]);
  const [workerId, setWorkerId] = useState<number | null>(route.params?.workerId ?? null);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const [history, setHistory] = useState<Advance[]>([]);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    navigation.setOptions({ title: t('advancesTitle') });
  }, [navigation, t]);

  useRefreshOnFocus(() => {
    const list = listWorkers();
    setWorkers(list);
    const activeId = workerId ?? list[0]?.id ?? null;
    if (activeId !== workerId) setWorkerId(activeId);
    if (activeId) {
      setHistory(listAdvances(activeId));
      setTotal(totalAdvances(activeId));
    } else {
      setHistory([]);
      setTotal(0);
    }
  }, [workerId]);

  const save = () => {
    const value = amountFromInput(amount);
    if (!workerId || value <= 0) {
      Alert.alert(t('validationAmount'));
      return;
    }
    addAdvance({ worker_id: workerId, amount: value, date, note: note.trim() ? note.trim() : null });
    setAmount('');
    setNote('');
    setHistory(listAdvances(workerId));
    setTotal(totalAdvances(workerId));
  };

  const remove = (advance: Advance) => {
    Alert.alert(t('delete'), t('deleteConfirm'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('delete'),
        style: 'destructive',
        onPress: () => {
          deleteAdvance(advance.id);
          if (workerId) {
            setHistory(listAdvances(workerId));
            setTotal(totalAdvances(workerId));
          }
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
      <WorkerPicker label={t('advancesFor')} workers={workers} value={workerId} onChange={setWorkerId} />

      <Card>
        <Field
          label={t('advancesAmount')}
          value={amount}
          onChangeText={setAmount}
          keyboardType="numeric"
          prefix={settings.currency}
          placeholder="0"
        />
        <DateField label={t('advancesDate')} value={date} onChange={setDate} />
        <Field label={t('advancesNote')} value={note} onChangeText={setNote} multiline />
        <AppButton label={t('advancesAdd')} onPress={save} />
      </Card>

      <Card>
        <SectionTitle>{t('advancesTotal')}</SectionTitle>
        <Text style={{ fontSize: type.h1, fontWeight: '800', color: colors.ink }}>{money(total)}</Text>
      </Card>

      <SectionTitle>{t('advancesHistory')}</SectionTitle>

      {history.length === 0 ? (
        <EmptyState title={t('advancesEmptyTitle')} body={t('advancesEmptyBody')} />
      ) : (
        history.map((advance) => (
          <Card key={advance.id} style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: type.h3, fontWeight: '800', color: colors.danger }}>{money(advance.amount)}</Text>
              <Text style={{ fontSize: type.small, color: colors.muted }}>{formatDate(advance.date, months)}</Text>
            </View>
            {advance.note ? (
              <Text style={{ fontSize: type.small, color: colors.muted }}>{advance.note}</Text>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('delete')}
              onPress={() => remove(advance)}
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
