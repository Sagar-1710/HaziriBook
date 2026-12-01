import { type RestoreResult, restoreBackup, serializeBackup, validateBackupText } from './backup';
import {
  CloudError,
  currentEmail,
  downloadBackup,
  getBackupModifiedTime,
  isSignedIn,
  signIn,
  signOut,
  uploadBackup,
} from './googleDrive';
import { getSetting, setSetting } from './settings';

export { CloudError };

const EMAIL_KEY = 'google_email';
const LAST_BACKUP_KEY = 'cloud_last_backup';

/** The Google account the user signed in with, remembered for the settings row. */
export function cloudEmail(): string | null {
  return getSetting(EMAIL_KEY) || null;
}

/** ISO timestamp of the last successful Drive upload. */
export function lastBackupAt(): string | null {
  return getSetting(LAST_BACKUP_KEY) || null;
}

export async function connectCloud(): Promise<string> {
  const email = await signIn();
  setSetting(EMAIL_KEY, email);
  return email;
}

export async function disconnectCloud(): Promise<void> {
  await signOut();
  setSetting(EMAIL_KEY, null);
  setSetting(LAST_BACKUP_KEY, null);
}

/** Uploads a snapshot of every table, overwriting the previous Drive backup. */
export async function backupToCloud(): Promise<string> {
  const modifiedAt = await uploadBackup(serializeBackup());
  const savedAt = modifiedAt.trim() || new Date().toISOString();
  setSetting(LAST_BACKUP_KEY, savedAt);
  return savedAt;
}

/** Reads the Drive backup timestamp if none is stored locally yet. */
export async function syncCloudBackupTime(): Promise<string | null> {
  const existing = lastBackupAt();
  if (existing) return existing;
  try {
    const modifiedAt = await getBackupModifiedTime();
    if (modifiedAt) setSetting(LAST_BACKUP_KEY, modifiedAt);
    return modifiedAt;
  } catch {
    return null;
  }
}

export function rememberCloudBackupTime(modifiedAt: string): void {
  const trimmed = modifiedAt.trim();
  if (trimmed) setSetting(LAST_BACKUP_KEY, trimmed);
}

/**
 * Downloads and validates the Drive backup without touching the database, so a
 * damaged file is rejected before the user commits to a restore.
 */
export async function fetchCloudBackup(): Promise<{ text: string; modifiedAt: string } | null> {
  const backup = await downloadBackup();
  if (!backup) return null;
  try {
    validateBackupText(backup.text);
  } catch {
    throw new CloudError('invalid-backup');
  }
  return backup;
}

/** Replaces all local data with an already validated backup file. */
export function applyCloudBackup(text: string): RestoreResult {
  return restoreBackup(text);
}

let autoBackupInFlight: Promise<void> | null = null;

/**
 * Runs at most one backup a day, and only when the user signed in and the
 * phone can reach Google. Every failure stays silent: this is a background
 * convenience, and the Settings screen is where errors are shown.
 */
export async function autoBackupIfDue(): Promise<void> {
  if (autoBackupInFlight) return autoBackupInFlight;
  autoBackupInFlight = (async () => {
    try {
      if (!cloudEmail() && !isSignedIn()) return;

      const last = lastBackupAt();
      if (last) {
        const lastDate = new Date(last);
        if (!Number.isNaN(lastDate.getTime()) && lastDate.toDateString() === new Date().toDateString()) {
          return;
        }
      }
      await backupToCloud();
    } catch {
      // Ignored on purpose; the next app start tries again.
    } finally {
      autoBackupInFlight = null;
    }
  })();
  return autoBackupInFlight;
}

/** Kept for callers that want the live native state rather than the stored email. */
export function cloudSignedIn(): boolean {
  return isSignedIn() || Boolean(currentEmail());
}
