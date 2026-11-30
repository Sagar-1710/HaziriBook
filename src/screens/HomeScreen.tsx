import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Card, EmptyState, IconBadge, Progress, SectionTitle, Screen, StatTile } from '../components/ui';
import { useApp } from '../context/AppProvider';
import { countByStatus, getMarkedCount } from '../services/attendance';
import { totalPendingWages } from '../domain/summary';
import { todayISO, weekdayIndexMondayFirst } from '../domain/date';
import { formatDateLong } from '../domain/format';
import { listWorkers } from '../services/workers';
import type { AppNavigation } from '../navigation/types';
import { useRefreshOnFocus } from '../hooks/useRefreshOnFocus';
import { radius, type } from '../theme/theme';

export default function HomeScreen() {
  const navigation = useNavigation<AppNavigation>();
  const { t, money, colors, months, weekdays } = useApp();

  const [activeWorkers, setActiveWorkers] = useState(0);
  const [pending, setPending] = useState(0);
  const [counts, setCounts] = useState({ present: 0, half_day: 0, absent: 0 });
  const [marked, setMarked] = useState(0);

  useRefreshOnFocus(() => {
    const today = todayISO();
    setActiveWorkers(listWorkers({ activeOnly: true }).length);
    setPending(totalPendingWages());
    setCounts(countByStatus(today));
    setMarked(getMarkedCount(today));
  });

  const today = todayISO();
  const unmarked = Math.max(activeWorkers - marked, 0);
  const dateLabel = `${weekdays[weekdayIndexMondayFirst(today)]}, ${formatDateLong(today, months)}`;

  if (activeWorkers === 0) {
    return (
      <Screen>
        <Hero>
          <Text style={{ fontSize: type.h2, fontWeight: '800', color: '#FFFFFF' }}>
            {t('homeGreeting')} 🙏
          </Text>
          <Text style={{ fontSize: type.small, color: 'rgba(255,255,255,0.8)' }}>{dateLabel}</Text>
        </Hero>
        <EmptyState
          title={t('homeNoWorkersTitle')}
          body={t('homeNoWorkersBody')}
          actionLabel={t('homeAddWorker')}
          onAction={() => navigation.navigate('WorkerForm', {})}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <Hero>
        <View>
          <Text style={{ fontSize: type.h2, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.2 }}>
            {t('homeGreeting')} 🙏
          </Text>
          <Text style={{ fontSize: type.small, color: 'rgba(255,255,255,0.78)', marginTop: 2 }}>{dateLabel}</Text>
        </View>

        <View style={{ gap: 2 }}>
          <Text style={{ fontSize: type.small, color: 'rgba(255,255,255,0.82)', fontWeight: '600' }}>
            {t('homePendingWages')}
          </Text>
          <Text style={{ fontSize: 38, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.8 }}>
            {money(pending)}
          </Text>
          <Text style={{ fontSize: type.tiny, color: 'rgba(255,255,255,0.78)', fontWeight: '600' }}>
            {t('homeActiveWorkers')} · {activeWorkers}
          </Text>
        </View>

        <View style={{ gap: 6 }}>
          <Progress value={marked / activeWorkers} tone="onPrimary" />
          <Text style={{ fontSize: type.tiny, color: 'rgba(255,255,255,0.82)', fontWeight: '600' }}>
            {t('homeTodayProgress', { done: marked, total: activeWorkers })}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('homeMarkAttendance')}
          onPress={() => navigation.navigate('Attendance')}
          style={({ pressed }) => ({
            minHeight: 52,
            borderRadius: radius.button,
            backgroundColor: '#FFFFFF',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.88 : 1,
          })}
        >
          <Text style={{ fontSize: type.body, fontWeight: '800', color: colors.primary }}>
            ✅  {t('homeMarkAttendance')}
          </Text>
        </Pressable>
      </Hero>

      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <IconBadge icon="📋" size={30} />
          <SectionTitle>{t('homeToday')}</SectionTitle>
        </View>
        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
          <StatTile label={t('homePresent')} value={String(counts.present)} tone="success" />
          <StatTile label={t('homeHalfDay')} value={String(counts.half_day)} tone="warn" />
          <StatTile label={t('homeAbsent')} value={String(counts.absent)} tone="danger" />
          <StatTile label={t('homeUnmarked')} value={String(unmarked)} tone="primary" />
        </View>
      </Card>

      <SectionTitle style={{ marginTop: 2, marginLeft: 4 }}>{t('homeQuickActions')}</SectionTitle>
      <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
        <QuickAction
          label={t('homeAdvances')}
          icon="💸"
          onPress={() => navigation.navigate('Advances', {})}
        />
        <QuickAction label={t('homePayments')} icon="💰" onPress={() => navigation.navigate('Payments', {})} />
        <QuickAction label={t('tabWorkers')} icon="👷" onPress={() => navigation.navigate('Workers')} />
        <QuickAction label={t('homeSites')} icon="📍" onPress={() => navigation.navigate('Sites')} />
      </View>
    </Screen>
  );
}

/** Deep-blue summary panel, used so the dashboard opens with one clear anchor. */
function Hero({ children }: { children: React.ReactNode }) {
  const { colors } = useApp();
  return (
    <View
      style={{
        backgroundColor: colors.primary,
        borderRadius: radius.card,
        padding: 18,
        gap: 16,
        overflow: 'hidden',
        shadowColor: colors.shadow,
        shadowOpacity: 0.18,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 8 },
        elevation: 4,
      }}
    >
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: 200,
          height: 200,
          borderRadius: 100,
          backgroundColor: 'rgba(255,255,255,0.08)',
          top: -90,
          right: -50,
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: 130,
          height: 130,
          borderRadius: 65,
          backgroundColor: 'rgba(255,255,255,0.06)',
          bottom: -60,
          left: -40,
        }}
      />
      {children}
    </View>
  );
}

function QuickAction({ label, icon, onPress }: { label: string; icon: string; onPress: () => void }) {
  const { colors } = useApp();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        flexGrow: 1,
        flexBasis: '46%',
        minHeight: 86,
        borderRadius: radius.card,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 14,
        gap: 6,
        justifyContent: 'center',
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <IconBadge icon={icon} size={34} />
      <Text style={{ fontSize: type.small, fontWeight: '700', color: colors.ink }}>{label}</Text>
    </Pressable>
  );
}
