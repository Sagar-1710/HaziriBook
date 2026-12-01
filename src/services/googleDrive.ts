import type * as GoogleSigninModule from '@react-native-google-signin/google-signin';
import { TurboModuleRegistry } from 'react-native';

import { BACKUP_FILE_NAME, DRIVE_APPDATA_SCOPE, GOOGLE_WEB_CLIENT_ID } from '../config/google';

const DRIVE_FILES_URL = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files';

/** Everything that can go wrong is reported with one of these codes. */
export type CloudErrorCode =
  | 'native-unavailable'
  | 'not-configured'
  | 'cancelled'
  | 'no-internet'
  | 'access-blocked'
  | 'signed-out'
  | 'invalid-backup'
  | 'drive-error';

export class CloudError extends Error {
  readonly code: CloudErrorCode;

  constructor(code: CloudErrorCode) {
    super(code);
    this.name = 'CloudError';
    this.code = code;
  }
}

type DriveRequest = {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
};

type DriveFile = { id: string; modifiedTime: string };

let cachedModule: typeof GoogleSigninModule | null | undefined;
let configured = false;

/**
 * Lazy-loads the native Google Sign-In module only when `RNGoogleSignin` is
 * registered in the binary so Expo Go can still boot and run offline features.
 */
function loadGoogleSignin(): typeof GoogleSigninModule | null {
  if (cachedModule !== undefined) return cachedModule;
  if (!TurboModuleRegistry.get('RNGoogleSignin')) {
    cachedModule = null;
    return null;
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  cachedModule = require('@react-native-google-signin/google-signin') as typeof GoogleSigninModule;
  return cachedModule;
}

function requireGoogleSignin(): typeof GoogleSigninModule {
  const mod = loadGoogleSignin();
  if (!mod) throw new CloudError('native-unavailable');
  return mod;
}

function configure(): typeof GoogleSigninModule | null {
  const mod = loadGoogleSignin();
  if (!mod) return null;
  if (!configured) {
    mod.GoogleSignin.configure({
      scopes: [DRIVE_APPDATA_SCOPE],
      ...(GOOGLE_WEB_CLIENT_ID ? { webClientId: GOOGLE_WEB_CLIENT_ID } : {}),
    });
    configured = true;
  }
  return mod;
}

function toCloudError(error: unknown): CloudError {
  if (error instanceof CloudError) return error;
  const mod = loadGoogleSignin();
  if (mod && mod.isErrorWithCode(error)) {
    if (error.code === mod.statusCodes.SIGN_IN_CANCELLED || error.code === mod.statusCodes.IN_PROGRESS) {
      return new CloudError('cancelled');
    }
    const message = String((error as { message?: unknown }).message ?? '');
    // Play Services uses code 10 when package name / SHA-1 do not match the
    // OAuth client registered in Google Cloud Console.
    if (error.code === '10' || /DEVELOPER_ERROR/i.test(message)) {
      return new CloudError('not-configured');
    }
    if (
      error.code === '7' ||
      error.code === '15' ||
      /network|timeout|unable to resolve host|failed to connect|ioexception/i.test(message)
    ) {
      return new CloudError('no-internet');
    }
    if (
      error.code === '12500' ||
      error.code === '17' ||
      /access.?blocked|access_denied|forbidden|not.?verified|403|permission/i.test(message)
    ) {
      return new CloudError('access-blocked');
    }
    if (/user-rejected|cancel/i.test(message)) {
      return new CloudError('cancelled');
    }
  }
  return new CloudError('drive-error');
}

// ---------------------------------------------------------------- account

export function isSignedIn(): boolean {
  const mod = configure();
  return mod ? mod.GoogleSignin.getCurrentUser() !== null : false;
}

export function currentEmail(): string | null {
  const mod = configure();
  return mod ? (mod.GoogleSignin.getCurrentUser()?.user.email ?? null) : null;
}

/** Opens the Google account picker. Resolves with the signed-in email. */
export async function signIn(): Promise<string> {
  const mod = requireGoogleSignin();
  configure();
  const { GoogleSignin, isSuccessResponse } = mod;
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    // Clear any leftover native session so tapping "Sign in" always shows the account picker.
    if (GoogleSignin.hasPreviousSignIn() || GoogleSignin.getCurrentUser()) {
      await GoogleSignin.signOut().catch(() => null);
    }
    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) throw new CloudError('cancelled');

    let user = response.data;
    if (!user.scopes.includes(DRIVE_APPDATA_SCOPE)) {
      const extra = await GoogleSignin.addScopes({ scopes: [DRIVE_APPDATA_SCOPE] });
      if (!extra || !isSuccessResponse(extra) || !extra.data.scopes.includes(DRIVE_APPDATA_SCOPE)) {
        await GoogleSignin.signOut().catch(() => null);
        throw new CloudError('access-blocked');
      }
      user = extra.data;
    }

    const email = user.user.email;
    if (!email) throw new CloudError('drive-error');
    return email;
  } catch (error) {
    throw toCloudError(error);
  }
}

export async function signOut(): Promise<void> {
  const mod = configure();
  if (!mod) return;
  await mod.GoogleSignin.signOut().catch(() => null);
}

async function accessToken(): Promise<string> {
  const mod = requireGoogleSignin();
  configure();
  const { GoogleSignin } = mod;
  if (!GoogleSignin.getCurrentUser()) {
    // The native session survives app restarts; restore it silently instead of
    // asking the user to tap "Sign in" again.
    const silent = await GoogleSignin.signInSilently().catch(() => null);
    if (!silent || silent.type !== 'success') throw new CloudError('signed-out');
  }
  try {
    const tokens = await GoogleSignin.getTokens();
    if (!tokens.accessToken) throw new CloudError('signed-out');
    return tokens.accessToken;
  } catch (error) {
    throw toCloudError(error);
  }
}

async function driveFetch(url: string, init: DriveRequest = {}) {
  const mod = requireGoogleSignin();
  const send = async (bearer: string) => {
    try {
      return await fetch(url, {
        method: init.method,
        body: init.body,
        headers: { ...init.headers, Authorization: `Bearer ${bearer}` },
      });
    } catch {
      throw new CloudError('no-internet');
    }
  };

  let token = await accessToken();
  let response = await send(token);
  if (response.status === 401) {
    // Android caches access tokens; drop the stale one and retry once.
    await mod.GoogleSignin.clearCachedAccessToken(token).catch(() => null);
    token = await accessToken();
    response = await send(token);
  }
  if (response.status === 401) throw new CloudError('signed-out');
  return response;
}

// ---------------------------------------------------------------- drive

function assertDriveOk(response: Response): void {
  if (response.ok) return;
  if (response.status === 403) throw new CloudError('access-blocked');
  throw new CloudError('drive-error');
}

async function findBackupFile(): Promise<DriveFile | null> {
  const query = encodeURIComponent(`name = '${BACKUP_FILE_NAME}' and trashed = false`);
  const fields = encodeURIComponent('files(id,name,modifiedTime)');
  const orderBy = encodeURIComponent('modifiedTime desc');
  const response = await driveFetch(
    `${DRIVE_FILES_URL}?spaces=appDataFolder&q=${query}&fields=${fields}&orderBy=${orderBy}&pageSize=1`
  );
  assertDriveOk(response);

  const body = (await response.json()) as { files?: DriveFile[] };
  return body.files?.[0] ?? null;
}

/** Returns the Drive timestamp of the existing backup, or null if none exists. */
export async function getBackupModifiedTime(): Promise<string | null> {
  const file = await findBackupFile();
  return file?.modifiedTime?.trim() || null;
}

/** Uploads (or overwrites) the single backup file. Returns its Drive timestamp. */
export async function uploadBackup(contents: string): Promise<string> {
  const existing = await findBackupFile();

  if (existing) {
    const response = await driveFetch(
      `${DRIVE_UPLOAD_URL}/${encodeURIComponent(existing.id)}?uploadType=media&fields=id,modifiedTime`,
      { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: contents }
    );
    assertDriveOk(response);
    const body = (await response.json().catch(() => null)) as { modifiedTime?: string } | null;
    return body?.modifiedTime?.trim() || new Date().toISOString();
  }

  const boundary = `haziribook-${Date.now()}`;
  const metadata = JSON.stringify({
    name: BACKUP_FILE_NAME,
    parents: ['appDataFolder'],
    mimeType: 'application/json',
  });
  const multipart = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    metadata,
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    contents,
    `--${boundary}--`,
    '',
  ].join('\r\n');

  const response = await driveFetch(`${DRIVE_UPLOAD_URL}?uploadType=multipart&fields=id,modifiedTime`, {
    method: 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body: multipart,
  });
  assertDriveOk(response);

  const body = (await response.json().catch(() => null)) as { modifiedTime?: string } | null;
  return body?.modifiedTime?.trim() || new Date().toISOString();
}

/** Downloads the backup file, or null when the user has no backup yet. */
export async function downloadBackup(): Promise<{ text: string; modifiedAt: string } | null> {
  const file = await findBackupFile();
  if (!file) return null;

  const response = await driveFetch(`${DRIVE_FILES_URL}/${encodeURIComponent(file.id)}?alt=media`);
  assertDriveOk(response);

  const text = await response.text();
  return { text, modifiedAt: file.modifiedTime };
}
