import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { AppIcon, type IconName } from '../components/AppIcon';
import { Card, EmptyState, IconBadge, Progress, Screen, SectionTitle, StatTile } from '../components/ui';
import { useApp } from '../context/AppProvider';
import { todayISO, weekdayIndexMondayFirst } from '../domain/date';
import { formatDateLong } from '../domain/format';
import { totalPendingWages } from '../domain/summary';
import { useRefreshOnFocus } from '../hooks/useRefreshOnFocus';
import type { AppNavigation } from '../navigation/types';
import { countByStatus, getMarkedCount } from '../services/attendance';
import { listWorkers } from '../services/workers';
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
          <HeroHeader greeting={t('homeGreeting')} dateLabel={dateLabel} />
        </Hero>
        <EmptyState
          icon="hardhat"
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
        <HeroHeader greeting={t('homeGreeting')} dateLabel={dateLabel} />

        <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,0.1)' }} />

        <View style={{ gap: 4 }}>
          <Text style={{ fontSize: type.small, color: colors.heroMuted, fontWeight: '600' }}>
            {t('homePendingWages')}
          </Text>
          <Text
            style={{
              fontSize: 38,
              fontWeight: '800',
              color: colors.heroInk,
              letterSpacing: -0.8,
              fontVariant: ['tabular-nums'],
            }}
          >
            {money(pending)}
          </Text>
          <Text style={{ fontSize: type.tiny, color: colors.heroMuted, fontWeight: '600' }}>
            {t('homeActiveWorkers')} · {activeWorkers}
          </Text>
        </View>

        <View style={{ gap: 6 }}>
          <Progress value={marked / activeWorkers} tone="onPrimary" />
          <Text style={{ fontSize: type.tiny, color: colors.heroMuted, fontWeight: '600' }}>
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
            backgroundColor: colors.accent,
            flexDirection: 'row',
            gap: 10,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.88 : 1,
          })}
        >
          <AppIcon name="attendance" size={20} color={colors.accentInk} accent={colors.accent} />
          <Text style={{ fontSize: type.body, fontWeight: '800', color: colors.accentInk }}>
            {t('homeMarkAttendance')}
          </Text>
        </Pressable>
      </Hero>

      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <IconBadge icon="attendance" size={32} tone="accent" />
          <SectionTitle>{t('homeToday')}</SectionTitle>
        </View>
        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
          <StatTile label={t('homePresent')} value={String(counts.present)} tone="success" />
          <StatTile label={t('homeHalfDay')} value={String(counts.half_day)} tone="warn" />
          <StatTile label={t('homeAbsent')} value={String(counts.absent)} tone="danger" />
          <StatTile label={t('homeUnmarked')} value={String(unmarked)} tone="accent" />
        </View>
      </Card>

      <SectionTitle style={{ marginTop: 2, marginLeft: 4 }}>{t('homeQuickActions')}</SectionTitle>
      <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
        <QuickAction
          label={t('homeAdvances')}
          icon="advance"
          onPress={() => navigation.navigate('Advances', {})}
        />
        <QuickAction
          label={t('homePayments')}
          icon="payment"
          onPress={() => navigation.navigate('Payments', {})}
        />
        <QuickAction
          label={t('tabWorkers')}
          icon="workers"
          onPress={() => navigation.navigate('Workers')}
        />
        <QuickAction
          label={t('homeSites')}
          icon="site"
          onPress={() => navigation.navigate('Sites')}
        />
      </View>
    </Screen>
  );
}

function HeroHeader({ greeting, dateLabel }: { greeting: string; dateLabel: string }) {
  const { colors } = useApp();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: type.h2, fontWeight: '800', color: colors.heroInk, letterSpacing: -0.2 }}>
          {greeting}
        </Text>
        <Text style={{ fontSize: type.small, color: colors.heroMuted, marginTop: 2 }}>{dateLabel}</Text>
      </View>
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: 14,
          backgroundColor: colors.accent,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <AppIcon name="hardhat" size={26} color={colors.accentInk} accent={colors.accent} />
      </View>
    </View>
  );
}

/** Charcoal site-ledger summary card topped with a #FAC004 safety-amber bar. */
function Hero({ children }: { children: React.ReactNode }) {
  const { colors } = useApp();
  return (
    <View
      style={{
        backgroundColor: colors.heroBg,
        borderRadius: radius.card,
        borderWidth: 1,
        borderColor: colors.heroBorder,
        overflow: 'hidden',
        shadowColor: colors.shadow,
        shadowOpacity: 0.2,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 6 },
        elevation: 4,
      }}
    >
      <View style={{ height: 4, backgroundColor: colors.accent }} />
      <View style={{ padding: 18, gap: 15 }}>{children}</View>
    </View>
  );
}

function QuickAction({ label, icon, onPress }: { label: string; icon: IconName; onPress: () => void }) {
  const { colors } = useApp();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        flexGrow: 1,
        flexBasis: '46%',
        minHeight: 88,
        borderRadius: radius.card,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 14,
        gap: 10,
        justifyContent: 'space-between',
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconBadge icon={icon} size={36} tone="accent" />
        <AppIcon name="chevronRight" size={16} color={colors.muted} accent={colors.accent} />
      </View>
      <Text style={{ fontSize: type.small, fontWeight: '700', color: colors.ink }}>{label}</Text>
    </Pressable>
  );
}
