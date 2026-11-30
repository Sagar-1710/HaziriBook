import { all, run } from '../db/client';
import type { Param } from '../types';

export type SettingsMap = Record<string, string>;

export function getSetting(key: string): string | null {
  const rows = all<{ value: string | null }>('SELECT value FROM settings WHERE key = ?', [key]);
  const value = rows[0]?.value;
  return value ?? null;
}

export function setSetting(key: string, value: string | null): void {
  run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value', [
    key,
    value,
  ]);
}

export function getAllSettings(): SettingsMap {
  const rows = all<{ key: string; value: string | null }>('SELECT key, value FROM settings');
  const map: SettingsMap = {};
  for (const row of rows) {
    map[row.key] = row.value ?? '';
  }
  return map;
}

export function setSettings(entries: Record<string, Param>): void {
  for (const [key, value] of Object.entries(entries)) {
    setSetting(key, value === null ? null : String(value));
  }
}
