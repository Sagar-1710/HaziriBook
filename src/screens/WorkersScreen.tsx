import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import { Image, Pressable, Text, TextInput, View } from 'react-native';

import { AppIcon } from '../components/AppIcon';
import { AppButton, Card, EmptyState, Screen } from '../components/ui';
import { useApp } from '../context/AppProvider';
import { useRefreshOnFocus } from '../hooks/useRefreshOnFocus';
import type { AppNavigation } from '../navigation/types';
import { listWorkers } from '../services/workers';
import { radius, type } from '../theme/theme';
import type { Worker } from '../types';

export default function WorkersScreen() {
  const navigation = useNavigation<AppNavigation>();
  const { t, money, colors } = useApp();
  const [query, setQuery] = useState('');
  const [workers, setWorkers] = useState<Worker[]>([]);

  useRefreshOnFocus(() => setWorkers(listWorkers({ search: query })), [query]);

  return (
    <Screen>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: colors.card,
          borderRadius: radius.pill,
          borderWidth: 1,
          borderColor: colors.border,
          paddingHorizontal: 16,
          minHeight: 54,
          gap: 10,
        }}
      >
        <AppIcon name="search" size={18} color={colors.muted} accent={colors.accent} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('workersSearch')}
          placeholderTextColor={colors.muted}
          accessibilityLabel={t('workersSearch')}
          style={{ flex: 1, fontSize: type.body, color: colors.ink, paddingVertical: 12 }}
        />
      </View>

      <AppButton label={t('workersAdd')} variant="accent" onPress={() => navigation.navigate('WorkerForm', {})} />

      {workers.length === 0 ? (
        <EmptyState icon="workers" title={t('workersEmptyTitle')} body={t('workersEmptyBody')} />
      ) : null}

      {workers.map((worker) => (
        <Pressable
          key={worker.id}
          accessibilityRole="button"
          onPress={() => navigation.navigate('WorkerDetail', { workerId: worker.id })}
        >
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
            {worker.photo_uri ? (
              <Image source={{ uri: worker.photo_uri }} style={{ width: 52, height: 52, borderRadius: 26 }} />
            ) : (
              <View
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 26,
                  backgroundColor: colors.accentSoft,
                  borderWidth: 1,
                  borderColor: colors.accent,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontSize: type.h3, fontWeight: '800', color: colors.accentDeep }}>
                  {worker.name.slice(0, 1).toUpperCase()}
                </Text>
              </View>
            )}

            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontSize: type.h3, fontWeight: '700', color: colors.ink }}>{worker.name}</Text>
              <Text style={{ fontSize: type.small, color: colors.muted }}>
                {t('workersRate', { amount: money(worker.daily_rate) })}
                {worker.phone ? `  ·  ${worker.phone}` : ''}
              </Text>
            </View>
            <AppIcon name="chevronRight" size={18} color={colors.muted} accent={colors.accent} />
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}
