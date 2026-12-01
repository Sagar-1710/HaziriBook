import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState, useColorScheme } from 'react-native';

import { migrate } from '../db/schema';
import { formatMoney, parseAmount } from '../domain/money';
import { MONTHS, WEEKDAYS_SHORT, translate, type Language, type TranslationKey } from '../i18n/translations';
import { autoBackupIfDue } from '../services/cloudBackup';
import { getAllSettings, setSetting } from '../services/settings';
import { darkColors, lightColors, type Colors } from '../theme/theme';

export type ThemeMode = 'light' | 'dark' | 'system';

export type AppSettings = {
  language: Language;
  currency: string;
  themeMode: ThemeMode;
  pin: string | null;
  reminder: boolean;
};

const DEFAULTS: AppSettings = {
  language: 'en',
  currency: '₹',
  themeMode: 'system',
  pin: null,
  reminder: false,
};

type AppContextValue = {
  ready: boolean;
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  reloadSettings: () => void;
  colors: Colors;
  isDark: boolean;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  money: (value: number) => string;
  amountFromInput: (text: string) => number;
  months: string[];
  weekdays: string[];
  locked: boolean;
  tryUnlock: (pin: string) => boolean;
  lockNow: () => void;
};

const AppContext = createContext<AppContextValue | null>(null);

function readSettings(): AppSettings {
  const stored = getAllSettings();
  const language = stored.language === 'hi' || stored.language === 'mr' ? stored.language : 'en';
  const themeMode =
    stored.theme_mode === 'light' || stored.theme_mode === 'dark' ? stored.theme_mode : 'system';
  return {
    language,
    currency: stored.currency || DEFAULTS.currency,
    themeMode,
    pin: stored.pin && stored.pin.length === 4 ? stored.pin : null,
    reminder: stored.reminder === '1',
  };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(DEFAULTS);
  const [locked, setLocked] = useState(false);
  const systemScheme = useColorScheme();

  useEffect(() => {
    migrate();
    const loaded = readSettings();
    setSettings(loaded);
    setLocked(Boolean(loaded.pin));
    setReady(true);
  }, []);

  // At most one Drive backup a day; it does nothing when signed out or offline.
  useEffect(() => {
    if (!ready) return;
    void autoBackupIfDue();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void autoBackupIfDue();
    });
    return () => sub.remove();
  }, [ready]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    if (patch.language !== undefined) setSetting('language', patch.language);
    if (patch.currency !== undefined) setSetting('currency', patch.currency);
    if (patch.themeMode !== undefined) setSetting('theme_mode', patch.themeMode);
    if (patch.reminder !== undefined) setSetting('reminder', patch.reminder ? '1' : '0');
    if (patch.pin !== undefined) setSetting('pin', patch.pin);
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const reloadSettings = useCallback(() => {
    setSettings(readSettings());
  }, []);

  const tryUnlock = useCallback(
    (pin: string) => {
      if (!settings.pin || pin === settings.pin) {
        setLocked(false);
        return true;
      }
      return false;
    },
    [settings.pin]
  );

  const lockNow = useCallback(() => setLocked(true), []);

  const isDark =
    settings.themeMode === 'dark' || (settings.themeMode === 'system' && systemScheme === 'dark');

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) =>
      translate(settings.language, key, vars),
    [settings.language]
  );

  const money = useCallback((value: number) => formatMoney(value, settings.currency), [settings.currency]);

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      settings,
      updateSettings,
      reloadSettings,
      colors: isDark ? darkColors : lightColors,
      isDark,
      t,
      money,
      amountFromInput: parseAmount,
      months: MONTHS[settings.language],
      weekdays: WEEKDAYS_SHORT[settings.language],
      locked,
      tryUnlock,
      lockNow,
    }),
    [ready, settings, updateSettings, reloadSettings, isDark, t, money, locked, tryUnlock, lockNow]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp must be used inside AppProvider');
  return value;
}
