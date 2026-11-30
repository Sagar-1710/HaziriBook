import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { getSetting, setSetting } from './settings';

const ID_KEY = 'reminder_notification_id';
const CHANNEL_ID = 'daily-reminder';
const HOUR = 20;
const MINUTE = 0;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/**
 * Best effort only. Android needs a channel before it will show the permission
 * prompt, but creating one throws in some Expo Go builds, and without it the
 * notification still arrives on the fallback "Miscellaneous" channel.
 */
async function ensureChannel(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Daily reminder',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
    return true;
  } catch {
    return false;
  }
}

async function allowsNotifications(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

export async function cancelDailyReminder(): Promise<void> {
  const id = getSetting(ID_KEY);
  if (id) {
    try {
      await Notifications.cancelScheduledNotificationAsync(id);
    } catch {
      // Already gone; nothing to do.
    }
    setSetting(ID_KEY, null);
  }
}

export type ReminderResult = 'ok' | 'denied' | 'error';

/** Sets one repeating 8:00 PM notification. */
export async function enableDailyReminder(body: string): Promise<ReminderResult> {
  let granted = false;
  try {
    granted = await allowsNotifications();
  } catch {
    return 'error';
  }
  if (!granted) return 'denied';

  const channelId = (await ensureChannel()) ? CHANNEL_ID : undefined;

  try {
    await cancelDailyReminder();

    const trigger: Notifications.NotificationTriggerInput =
      Platform.OS === 'android'
        ? {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour: HOUR,
            minute: MINUTE,
            ...(channelId ? { channelId } : {}),
          }
        : {
            type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
            hour: HOUR,
            minute: MINUTE,
            repeats: true,
          };

    const id = await Notifications.scheduleNotificationAsync({
      content: { title: 'HaziriBook', body },
      trigger,
    });
    setSetting(ID_KEY, id);
    return 'ok';
  } catch {
    return 'error';
  }
}

/** Re-creates the schedule after a reinstall or a restored backup. */
export async function syncReminder(enabled: boolean, body: string): Promise<void> {
  if (!enabled) {
    await cancelDailyReminder();
    return;
  }
  if (!getSetting(ID_KEY)) {
    await enableDailyReminder(body);
  }
}
