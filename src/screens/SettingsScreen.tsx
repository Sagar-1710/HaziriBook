import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import { Alert, Linking, Modal, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { type IconName } from '../components/AppIcon';
import { PinPad } from '../components/PinPad';
import { AppButton, AppSwitch, Card, Chip, IconBadge, Screen, SectionTitle, Sheet } from '../components/ui';
import { useApp } from '../context/AppProvider';
import { clearAllData } from '../db/seed';
import { useRefreshOnFocus } from '../hooks/useRefreshOnFocus';
import { LANGUAGES } from '../i18n/translations';
import { pickBackupFile, readBackupText, restoreBackup, shareBackupFile, writeBackupFile } from '../services/backup';
import {
  applyCloudBackup,
  backupToCloud,
  CloudError,
  cloudEmail,
  connectCloud,
  disconnectCloud,
  fetchCloudBackup,
  lastBackupAt,
  rememberCloudBackupTime,
  syncCloudBackupTime,
} from '../services/cloudBackup';
import { cancelDailyReminder, enableDailyReminder } from '../services/reminder';
import type { RootNavigation } from '../navigation/types';
import { type } from '../theme/theme';

const APP_VERSION = '1.0.0';
const REMINDER_BODY = 'Aaj ki hajri lagayi?';

type ReminderNote = { icon: IconName; title: string; body: string; denied?: boolean };

export default function SettingsScreen() {
  const navigation = useNavigation<RootNavigation>();
  const { t, colors, settings, updateSettings, reloadSettings, lockNow } = useApp();

  const [pinStep, setPinStep] = useState<'enter' | 'confirm' | null>(null);
  const [firstPin, setFirstPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  const [reminderAsk, setReminderAsk] = useState(false);
  const [reminderBusy, setReminderBusy] = useState(false);
  const [reminderNote, setReminderNote] = useState<ReminderNote | null>(null);

  const [cloudUser, setCloudUser] = useState<string | null>(() => cloudEmail());
  const [cloudLast, setCloudLast] = useState<string | null>(() => lastBackupAt());
  const [cloudBusy, setCloudBusy] = useState<'signin' | 'signout' | 'backup' | 'restore' | null>(null);
  const [cloudNote, setCloudNote] = useState<string | null>(null);

  useRefreshOnFocus(() => {
    setCloudUser(cloudEmail());
    setCloudLast(lastBackupAt());
  });

  const closePin = () => {
    setPinStep(null);
    setFirstPin('');
    setPinError(null);
  };

  /** Asks in the app's own style first; the Android prompt only comes after Allow. */
  const toggleReminder = (enabled: boolean) => {
    if (enabled) {
      setReminderAsk(true);
      return;
    }
    void (async () => {
      await cancelDailyReminder();
      updateSettings({ reminder: false });
      setReminderNote({ icon: 'bellOff', title: t('settingsReminder'), body: t('settingsReminderOff') });
    })();
  };

  const allowReminder = async () => {
    setReminderAsk(false);
    setReminderBusy(true);
    const result = await enableDailyReminder(REMINDER_BODY);
    setReminderBusy(false);

    if (result === 'ok') {
      updateSettings({ reminder: true });
      setReminderNote({ icon: 'bell', title: t('reminderOkTitle'), body: t('settingsReminderOn') });
      return;
    }
    updateSettings({ reminder: false });
    setReminderNote(
      result === 'denied'
        ? { icon: 'lock', title: t('reminderDeniedTitle'), body: t('reminderDeniedBody'), denied: true }
        : { icon: 'alert', title: t('reminderErrorTitle'), body: t('settingsReminderError') }
    );
  };

  const openPhoneSettings = () => {
    setReminderNote(null);
    void Linking.openSettings().catch(() => undefined);
  };

  /** Plain words instead of raw Google / Drive errors. */
  const cloudMessage = (error: unknown) => {
    const code = error instanceof CloudError ? error.code : 'drive-error';
    if (code === 'native-unavailable') return t('cloudNativeUnavailable');
    if (code === 'no-internet') return t('cloudNoInternet');
    if (code === 'cancelled') return t('cloudCancelled');
    if (code === 'access-blocked') return t('cloudAccessBlocked');
    if (code === 'not-configured') return t('cloudNotConfigured');
    if (code === 'signed-out') return t('cloudSignInAgain');
    if (code === 'invalid-backup') return t('cloudInvalid');
    return t('cloudError');
  };

  const signInGoogle = async () => {
    setCloudNote(null);
    setCloudBusy('signin');
    try {
      setCloudUser(await connectCloud());
      const stored = lastBackupAt();
      setCloudLast(stored ?? (await syncCloudBackupTime()));
    } catch (error) {
      if (error instanceof CloudError && error.code === 'cancelled') {
        setCloudNote(t('cloudCancelled'));
      } else {
        Alert.alert(t('settingsCloud'), cloudMessage(error));
      }
    } finally {
      setCloudBusy(null);
    }
  };

  const signOutGoogle = () => {
    setCloudNote(null);
    void (async () => {
      setCloudBusy('signout');
      await disconnectCloud();
      setCloudUser(null);
      setCloudLast(null);
      setCloudBusy(null);
    })();
  };

  const backupNow = async () => {
    setCloudNote(null);
    setCloudBusy('backup');
    try {
      setCloudLast(await backupToCloud());
      Alert.alert(t('cloudBackupDone'));
    } catch (error) {
      if (error instanceof CloudError && error.code === 'signed-out') setCloudUser(null);
      Alert.alert(t('settingsCloud'), cloudMessage(error));
    } finally {
      setCloudBusy(null);
    }
  };

  const restoreCloud = async () => {
    setCloudNote(null);
    setCloudBusy('restore');
    let backup: Awaited<ReturnType<typeof fetchCloudBackup>> = null;
    try {
      // Download and validate first, so a damaged file never reaches the database.
      backup = await fetchCloudBackup();
    } catch (error) {
      if (error instanceof CloudError && error.code === 'signed-out') setCloudUser(null);
      Alert.alert(t('settingsCloud'), cloudMessage(error));
      return;
    } finally {
      setCloudBusy(null);
    }

    if (!backup) {
      Alert.alert(t('settingsCloud'), t('cloudRestoreEmpty'));
      return;
    }

    const text = backup.text;
    const modifiedAt = backup.modifiedAt;
    Alert.alert(t('cloudRestoreTitle'), t('cloudRestoreBody'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('cloudRestore'),
        style: 'destructive',
        onPress: () => {
          try {
            applyCloudBackup(text);
            if (!lastBackupAt() && modifiedAt) {
              rememberCloudBackupTime(modifiedAt);
              setCloudLast(modifiedAt);
            }
            reloadSettings();
            Alert.alert(t('cloudRestoreDone'));
          } catch {
            Alert.alert(t('cloudInvalid'));
          }
        },
      },
    ]);
  };

  const backup = async () => {
    try {
      const uri = await writeBackupFile();
      await shareBackupFile(uri);
      Alert.alert(t('settingsBackupDone'));
    } catch (error) {
      Alert.alert(
        error instanceof Error && error.message === 'sharing-unavailable'
          ? t('settingsShareUnavailable')
          : t('reportsError')
      );
    }
  };

  const restore = async () => {
    try {
      const uri = await pickBackupFile();
      if (!uri) return;
      const text = await readBackupText(uri);
      Alert.alert(t('settingsRestoreTitle'), t('settingsRestoreBody'), [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('settingsRestore'),
          onPress: () => {
            try {
              restoreBackup(text);
              reloadSettings();
              Alert.alert(t('settingsRestoreDone'));
            } catch {
              Alert.alert(t('settingsRestoreFailed'));
            }
          },
        },
      ]);
    } catch {
      Alert.alert(t('settingsRestoreFailed'));
    }
  };

  const erase = () => {
    Alert.alert(t('settingsEraseTitle'), `${t('settingsEraseBody')}\n\n${t('deleteConfirm')}`, [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('delete'),
        style: 'destructive',
        onPress: () => {
          clearAllData();
          reloadSettings();
        },
      },
    ]);
  };

  return (
    <Screen>
      <Card style={{ gap: 14 }}>
        <GroupHeader icon="globe" title={t('settingsLanguage')} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {LANGUAGES.map((language) => (
            <Chip
              key={language.code}
              label={language.label}
              active={settings.language === language.code}
              onPress={() => updateSettings({ language: language.code })}
            />
          ))}
        </View>
      </Card>

      <Card style={{ gap: 14 }}>
        <GroupHeader icon="palette" title={t('settingsTheme')} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Chip
            label={t('settingsThemeLight')}
            active={settings.themeMode === 'light'}
            onPress={() => updateSettings({ themeMode: 'light' })}
          />
          <Chip
            label={t('settingsThemeDark')}
            active={settings.themeMode === 'dark'}
            onPress={() => updateSettings({ themeMode: 'dark' })}
          />
          <Chip
            label={t('settingsThemeSystem')}
            active={settings.themeMode === 'system'}
            onPress={() => updateSettings({ themeMode: 'system' })}
          />
        </View>
      </Card>

      <Card style={{ gap: 14 }}>
        <SettingRow
          icon="lock"
          title={t('settingsLock')}
          hint={t('settingsLockHint')}
          value={Boolean(settings.pin)}
          onValueChange={(enabled) => {
            if (enabled) {
              setPinError(null);
              setPinStep('enter');
              return;
            }
            Alert.alert(t('settingsLock'), t('deleteConfirm'), [
              { text: t('cancel'), style: 'cancel' },
              {
                text: t('delete'),
                style: 'destructive',
                onPress: () => updateSettings({ pin: null }),
              },
            ]);
          }}
        />
        {settings.pin ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <AppButton
              label={t('settingsChangePin')}
              variant="ghost"
              onPress={() => setPinStep('enter')}
              style={{ flex: 1 }}
            />
            <AppButton label={t('settingsLockNow')} variant="soft" onPress={lockNow} style={{ flex: 1 }} />
          </View>
        ) : null}
      </Card>

      <Card style={{ gap: 14 }}>
        <SettingRow
          icon="bell"
          title={t('settingsReminder')}
          hint={t('settingsReminderHint')}
          value={settings.reminder}
          onValueChange={toggleReminder}
        />
      </Card>

      <Card style={{ gap: 12 }}>
        <GroupHeader icon="cloud" title={t('settingsCloud')} />
        {cloudUser ? (
          <>
            <Text style={{ fontSize: type.small, color: colors.ink, fontWeight: '600' }}>
              {t('cloudSignedInAs', { email: cloudUser })}
            </Text>
            <AppButton
              label={t('cloudBackupNow')}
              variant="accent"
              onPress={() => void backupNow()}
              loading={cloudBusy === 'backup'}
            />
            <Text style={{ fontSize: type.tiny, color: colors.muted, marginTop: -4 }}>
              {cloudLast
                ? t('cloudLastBackup', { time: formatBackupTime(cloudLast) })
                : t('cloudNeverBackedUp')}
            </Text>
            <AppButton
              label={t('cloudRestore')}
              variant="ghost"
              onPress={() => void restoreCloud()}
              loading={cloudBusy === 'restore'}
            />
            <AppButton
              label={t('cloudSignOut')}
              variant="ghost"
              onPress={signOutGoogle}
              loading={cloudBusy === 'signout'}
            />
          </>
        ) : (
          <>
            <AppButton
              label={t('cloudSignIn')}
              variant="accent"
              onPress={() => void signInGoogle()}
              loading={cloudBusy === 'signin'}
            />
            {cloudNote ? (
              <Text style={{ fontSize: type.tiny, color: colors.warn, marginTop: -4 }}>{cloudNote}</Text>
            ) : null}
            <Text style={{ fontSize: type.tiny, color: colors.muted, marginTop: -4 }}>{t('settingsCloudHint')}</Text>
          </>
        )}
        <Text style={{ fontSize: type.tiny, color: colors.muted }}>{t('cloudAuto')}</Text>
      </Card>

      <Card style={{ gap: 12 }}>
        <GroupHeader icon="data" title={t('settingsData')} />
        <AppButton label={t('settingsSites')} variant="ghost" onPress={() => navigation.navigate('Sites')} />
        <Text style={{ fontSize: type.tiny, color: colors.muted, marginTop: -4 }}>{t('settingsSitesHint')}</Text>
        <AppButton label={t('settingsBackup')} variant="ghost" onPress={backup} />
        <Text style={{ fontSize: type.tiny, color: colors.muted, marginTop: -4 }}>{t('settingsBackupHint')}</Text>
        <AppButton label={t('settingsRestore')} variant="ghost" onPress={restore} />
        <Text style={{ fontSize: type.tiny, color: colors.muted, marginTop: -4 }}>{t('settingsRestoreHint')}</Text>
        <AppButton label={t('settingsErase')} variant="danger" onPress={erase} />
      </Card>

      <Card style={{ gap: 8 }}>
        <GroupHeader icon="info" title={t('settingsAbout')} />
        <Text style={{ fontSize: type.small, color: colors.muted }}>{t('settingsAboutBody')}</Text>
        <Text style={{ fontSize: type.tiny, color: colors.muted }}>{t('settingsVersion', { version: APP_VERSION })}</Text>
      </Card>

      <Sheet visible={reminderAsk} onClose={() => setReminderAsk(false)}>
        <View style={{ alignItems: 'center', gap: 8, paddingHorizontal: 4 }}>
          <IconBadge icon="bell" size={64} tone="accent" />
          <Text
            style={{
              fontSize: type.h3,
              fontWeight: '800',
              color: colors.ink,
              textAlign: 'center',
              marginTop: 4,
            }}
          >
            {t('reminderAskTitle')}
          </Text>
          <Text style={{ fontSize: type.small, color: colors.muted, textAlign: 'center', lineHeight: 21 }}>
            {t('reminderAskBody')}
          </Text>
        </View>
        <View style={{ gap: 8, marginTop: 6 }}>
          <AppButton label={t('reminderAllow')} variant="accent" onPress={() => void allowReminder()} loading={reminderBusy} />
          <AppButton label={t('reminderLater')} variant="ghost" onPress={() => setReminderAsk(false)} />
        </View>
      </Sheet>

      <Sheet visible={reminderNote !== null} onClose={() => setReminderNote(null)}>
        <View style={{ alignItems: 'center', gap: 8, paddingHorizontal: 4 }}>
          <IconBadge icon={reminderNote?.icon ?? 'bell'} size={64} tone={reminderNote?.denied ? 'warn' : 'accent'} />
          <Text
            style={{ fontSize: type.h3, fontWeight: '800', color: colors.ink, textAlign: 'center', marginTop: 4 }}
          >
            {reminderNote?.title}
          </Text>
          <Text style={{ fontSize: type.small, color: colors.muted, textAlign: 'center', lineHeight: 21 }}>
            {reminderNote?.body}
          </Text>
        </View>
        <View style={{ gap: 8, marginTop: 6 }}>
          {reminderNote?.denied ? (
            <AppButton label={t('reminderOpenSettings')} variant="accent" onPress={openPhoneSettings} />
          ) : null}
          <AppButton label={t('gotIt')} variant={reminderNote?.denied ? 'ghost' : 'primary'} onPress={() => setReminderNote(null)} />
        </View>
      </Sheet>

      <Modal visible={pinStep !== null} animationType="slide" onRequestClose={closePin}>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('close')}
            onPress={closePin}
            style={{ paddingHorizontal: 20, paddingVertical: 14 }}
          >
            <Text style={{ fontSize: type.body, fontWeight: '700', color: colors.accentDeep }}>{t('close')}</Text>
          </Pressable>
          {pinStep === 'enter' ? (
            <PinPad
              key="enter"
              title={t('pinTitle')}
              onSubmit={(pin) => {
                setFirstPin(pin);
                setPinError(null);
                setPinStep('confirm');
                return true;
              }}
            />
          ) : (
            <PinPad
              key="confirm"
              title={t('pinConfirm')}
              error={pinError}
              onSubmit={(pin) => {
                if (pin !== firstPin) {
                  setPinError(t('pinMismatch'));
                  return false;
                }
                updateSettings({ pin });
                closePin();
                return true;
              }}
            />
          )}
        </SafeAreaView>
      </Modal>
    </Screen>
  );
}

function formatBackupTime(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleString();
}

function GroupHeader({ icon, title }: { icon: IconName; title: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <IconBadge icon={icon} size={32} tone="accent" />
      <SectionTitle>{title}</SectionTitle>
    </View>
  );
}

function SettingRow({
  icon,
  title,
  hint,
  value,
  onValueChange,
}: {
  icon: IconName;
  title: string;
  hint: string;
  value: boolean;
  onValueChange: (next: boolean) => void;
}) {
  const { colors } = useApp();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <IconBadge icon={icon} size={40} tone="accent" />
      <View style={{ flex: 1, gap: 1 }}>
        <Text style={{ fontSize: type.body, fontWeight: '700', color: colors.ink }}>{title}</Text>
        <Text style={{ fontSize: type.tiny, color: colors.muted }}>{hint}</Text>
      </View>
      <AppSwitch value={value} onValueChange={onValueChange} />
    </View>
  );
}
