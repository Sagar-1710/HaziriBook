import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '../context/AppProvider';
import AdvancesScreen from '../screens/AdvancesScreen';
import AttendanceScreen from '../screens/AttendanceScreen';
import HomeScreen from '../screens/HomeScreen';
import PaymentsScreen from '../screens/PaymentsScreen';
import ReportsScreen from '../screens/ReportsScreen';
import SettingsScreen from '../screens/SettingsScreen';
import SitesScreen from '../screens/SitesScreen';
import WorkerDetailScreen from '../screens/WorkerDetailScreen';
import WorkerFormScreen from '../screens/WorkerFormScreen';
import WorkersScreen from '../screens/WorkersScreen';
import type { RootStackParamList, TabParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

const TAB_ICONS: Record<keyof TabParamList, string> = {
  Home: '🏠',
  Attendance: '✅',
  Workers: '👷',
  Reports: '📄',
  Settings: '⚙️',
};

function Tabs() {
  const { t, colors } = useApp();
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.ink,
        headerTitleStyle: { fontWeight: '800', fontSize: 20 },
        headerShadowVisible: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 62 + insets.bottom,
          paddingTop: 9,
          paddingBottom: insets.bottom + 6,
          shadowColor: colors.shadow,
          shadowOpacity: 0.1,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: -4 },
          elevation: 10,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
        tabBarIcon: ({ focused }) => (
          <View
            style={{
              width: 46,
              height: 28,
              borderRadius: 999,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: focused ? colors.primarySoft : 'transparent',
            }}
          >
            <Text style={{ fontSize: 17, opacity: focused ? 1 : 0.55 }}>{TAB_ICONS[route.name]}</Text>
          </View>
        ),
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: t('appName'), tabBarLabel: t('tabHome') }} />
      <Tab.Screen
        name="Attendance"
        component={AttendanceScreen}
        options={{ title: t('attendanceTitle'), tabBarLabel: t('tabAttendance') }}
      />
      <Tab.Screen
        name="Workers"
        component={WorkersScreen}
        options={{ title: t('workersTitle'), tabBarLabel: t('tabWorkers') }}
      />
      <Tab.Screen
        name="Reports"
        component={ReportsScreen}
        options={{ title: t('reportsTitle'), tabBarLabel: t('tabReports') }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ title: t('settingsTitle'), tabBarLabel: t('tabSettings') }}
      />
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  const { t, colors } = useApp();

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.ink,
        headerTitleStyle: { fontWeight: '800' },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
      <Stack.Screen
        name="WorkerDetail"
        component={WorkerDetailScreen}
        options={{ title: t('workerDetails') }}
      />
      <Stack.Screen name="WorkerForm" component={WorkerFormScreen} options={{ title: t('workersAdd') }} />
      <Stack.Screen name="Advances" component={AdvancesScreen} options={{ title: t('advancesTitle') }} />
      <Stack.Screen name="Payments" component={PaymentsScreen} options={{ title: t('paymentsTitle') }} />
      <Stack.Screen name="Sites" component={SitesScreen} options={{ title: t('sitesTitle') }} />
    </Stack.Navigator>
  );
}
