import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { CompositeNavigationProp, NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

export type TabParamList = {
  Home: undefined;
  Attendance: undefined;
  Workers: undefined;
  Reports: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  WorkerDetail: { workerId: number };
  WorkerForm: { workerId?: number };
  Advances: { workerId?: number } | undefined;
  Payments: { workerId?: number } | undefined;
  Sites: undefined;
};

/** Tab screens can reach both tabs and stack screens through this type. */
export type AppNavigation = CompositeNavigationProp<
  BottomTabNavigationProp<TabParamList>,
  NativeStackNavigationProp<RootStackParamList>
>;

export type RootNavigation = NativeStackNavigationProp<RootStackParamList>;
