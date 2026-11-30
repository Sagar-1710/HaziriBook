import React from 'react';
import { ScrollView, Text, View } from 'react-native';

import { useApp } from '../context/AppProvider';
import type { Worker } from '../types';
import { type } from '../theme/theme';
import { Chip, Card } from './ui';

export function WorkerPicker({
  label,
  workers,
  value,
  onChange,
}: {
  label: string;
  workers: Worker[];
  value: number | null;
  onChange: (workerId: number) => void;
}) {
  const { colors } = useApp();
  return (
    <Card style={{ paddingVertical: 12 }}>
      <Text style={{ fontSize: type.small, fontWeight: '700', color: colors.muted }}>{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
        {workers.map((worker) => (
          <Chip
            key={worker.id}
            label={worker.name}
            active={value === worker.id}
            onPress={() => onChange(worker.id)}
          />
        ))}
        {workers.length === 0 ? (
          <View style={{ paddingVertical: 8 }}>
            <Text style={{ color: colors.muted, fontSize: type.small }}>—</Text>
          </View>
        ) : null}
      </ScrollView>
    </Card>
  );
}
