import { type BottomTabBarProps, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon, type IconName } from '../components/AppIcon';
import { TabBarInsetProvider } from '../components/ui';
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
import { radius } from '../theme/theme';
import type { RootStackParamList, TabParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

const TAB_ICONS: Record<keyof TabParamList, IconName> = {
  Home: 'home',
  Attendance: 'attendance',
  Workers: 'workers',
  Reports: 'reports',
  Settings: 'settings',
};

/**
 * Floating stadium-pill bottom bar (rectangular with half-circle ends)
 * styled in Site Amber & Charcoal.
 */
function FloatingTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { colors, isDark } = useApp();
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: 14,
        right: 14,
        bottom: Math.max(insets.bottom, 10) + 6,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          height: 68,
          paddingHorizontal: 7,
          borderRadius: radius.pill,
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: colors.border,
          shadowColor: colors.shadow,
          shadowOpacity: isDark ? 0.5 : 0.14,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 6 },
          elevation: 12,
        }}
      >
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const focused = state.index === index;
          const label =
            typeof options.tabBarLabel === 'string'
              ? options.tabBarLabel
              : options.title ?? route.name;
          const iconName = TAB_ICONS[route.name as keyof TabParamList];

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={focused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
              onPress={onPress}
              onLongPress={onLongPress}
              style={({ pressed }) => ({
                flex: 1,
                height: 54,
                borderRadius: radius.pill,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 2,
                paddingHorizontal: 4,
                backgroundColor: focused ? colors.accent : 'transparent',
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <AppIcon
                name={iconName}
                size={20}
                color={focused ? colors.accentInk : colors.muted}
                accent={focused ? colors.accent : colors.accent}
                filled={focused}
              />
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.82}
                style={{
                  fontSize: 10.5,
                  fontWeight: focused ? '800' : '600',
                  color: focused ? colors.accentInk : colors.muted,
                }}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function Tabs() {
  const { t, colors } = useApp();

  return (
    <TabBarInsetProvider>
      <Tab.Navigator
        tabBar={(props) => <FloatingTabBar {...props} />}
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.ink,
          headerTitleStyle: { fontWeight: '800', fontSize: 20 },
          headerShadowVisible: false,
          sceneStyle: { backgroundColor: colors.bg },
        }}
      >
        <Tab.Screen
          name="Home"
          component={HomeScreen}
          options={{
            title: t('appName'),
            tabBarLabel: t('tabHome'),
            headerLeft: () => (
              <View style={{ marginLeft: 16 }}>
                <AppIcon name="hardhat" size={26} color={colors.ink} accent={colors.accent} />
              </View>
            ),
          }}
        />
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
    </TabBarInsetProvider>
  );
}

export default function RootNavigator() {
  const { t, colors } = useApp();

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.ink,
        headerTitleStyle: { fontWeight: '800', fontSize: 20 },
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
