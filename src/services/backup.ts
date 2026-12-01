import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { all, run, transaction } from '../db/client';
import type { Advance, Attendance, Payment, Site, Worker } from '../types';

const BACKUP_APP = 'HaziriBook';
const BACKUP_VERSION = 1;

type BackupFile = {
  app: string;
  version: number;
  exported_at: string;
  data: {
    workers: Worker[];
    sites: Site[];
    attendance: Attendance[];
    advances: Advance[];
    payments: Payment[];
    settings: Array<{ key: string; value: string | null }>;
  };
};

function snapshot(): BackupFile {
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exported_at: new Date().toISOString(),
    data: {
      workers: all<Worker>('SELECT * FROM workers ORDER BY id'),
      sites: all<Site>('SELECT * FROM sites ORDER BY id'),
      attendance: all<Attendance>('SELECT * FROM attendance ORDER BY id'),
      advances: all<Advance>('SELECT * FROM advances ORDER BY id'),
      payments: all<Payment>('SELECT * FROM payments ORDER BY id'),
      // Device-local values (PIN, notification id, Google account, last cloud
      // upload) belong to this phone, so they never travel in a file.
      settings: all<{ key: string; value: string | null }>(
        "SELECT key, value FROM settings WHERE key NOT IN ('pin', 'reminder_notification_id', 'google_email', 'cloud_last_backup') ORDER BY key"
      ),
    },
  };
}

export function serializeBackup(): string {
  return JSON.stringify(snapshot(), null, 2);
}

/** Writes the backup into the cache directory and returns its uri. */
export async function writeBackupFile(): Promise<string> {
  const stamp = new Date().toISOString().slice(0, 10);
  const file = new File(Paths.cache, `haziribook-backup-${stamp}.json`);
  try {
    file.create({ overwrite: true, intermediates: true });
  } catch {
    // The file may already exist; writing over it is fine.
  }
  await file.write(serializeBackup());
  return file.uri;
}

export async function shareBackupFile(uri: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('sharing-unavailable');
  await Sharing.shareAsync(uri, { mimeType: 'application/json', dialogTitle: 'HaziriBook backup' });
}

export async function pickBackupFile(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain', '*/*'],
    copyToCacheDirectory: true,
  });
  if (result.canceled) return null;
  const asset = result.assets?.[0];
  return asset?.uri ?? null;
}

export async function readBackupText(uri: string): Promise<string> {
  return new File(uri).text();
}

function isBackupFile(value: unknown): value is BackupFile {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<BackupFile>;
  if (candidate.app !== BACKUP_APP || !candidate.data) return false;
  const data = candidate.data;
  return (
    Array.isArray(data.workers) &&
    Array.isArray(data.sites) &&
    Array.isArray(data.attendance) &&
    Array.isArray(data.advances) &&
    Array.isArray(data.payments) &&
    (data.settings === undefined || Array.isArray(data.settings))
  );
}

export type RestoreResult = { workers: number; attendance: number; advances: number; payments: number };

/** Throws 'invalid-backup' when the text is not a HaziriBook backup. */
export function validateBackupText(text: string): void {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('invalid-backup');
  }
  if (!isBackupFile(parsed)) throw new Error('invalid-backup');
}

/** Replaces the whole database with the backup contents. */
export function restoreBackup(text: string): RestoreResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('invalid-backup');
  }
  if (!isBackupFile(parsed)) throw new Error('invalid-backup');

  const { data } = parsed;
  // Device-local values are not part of the backup, so keep them across a restore.
  const deviceSettings = all<{ key: string; value: string | null }>(
    "SELECT key, value FROM settings WHERE key IN ('pin', 'reminder_notification_id', 'google_email', 'cloud_last_backup')"
  );

  transaction(() => {
    ['attendance', 'advances', 'payments', 'workers', 'sites', 'settings'].forEach((table) => {
      run(`DELETE FROM ${table}`);
    });

    for (const worker of data.workers) {
      run(
        'INSERT INTO workers (id, name, phone, daily_rate, photo_uri, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [
          worker.id,
          worker.name,
          worker.phone,
          worker.daily_rate,
          worker.photo_uri,
          worker.is_active,
          worker.created_at,
        ]
      );
    }
    for (const site of data.sites) {
      run('INSERT INTO sites (id, name, location) VALUES (?, ?, ?)', [site.id, site.name, site.location]);
    }
    for (const row of data.attendance) {
      run(
        'INSERT INTO attendance (id, worker_id, date, status, site_id, note) VALUES (?, ?, ?, ?, ?, ?)',
        [row.id, row.worker_id, row.date, row.status, row.site_id, row.note]
      );
    }
    for (const row of data.advances) {
      run('INSERT INTO advances (id, worker_id, amount, date, note) VALUES (?, ?, ?, ?, ?)', [
        row.id,
        row.worker_id,
        row.amount,
        row.date,
        row.note,
      ]);
    }
    for (const row of data.payments) {
      run(
        'INSERT INTO payments (id, worker_id, amount, date, period_from, period_to, note) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [row.id, row.worker_id, row.amount, row.date, row.period_from, row.period_to, row.note]
      );
    }
    for (const row of data.settings ?? []) {
      run('INSERT INTO settings (key, value) VALUES (?, ?)', [row.key, row.value]);
    }
    for (const row of deviceSettings) {
      run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [row.key, row.value]);
    }
  });

  return {
    workers: data.workers.length,
    attendance: data.attendance.length,
    advances: data.advances.length,
    payments: data.payments.length,
  };
}