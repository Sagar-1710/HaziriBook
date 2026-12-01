/**
 * Google setup for HaziriBook's cloud backup.
 *
 * Android sign-in is authorised by the *Android* OAuth client you register in
 * Google Cloud Console: it is matched by package name + signing SHA-1, so no
 * client secret is shipped in the APK.
 *
 * The "Web application" client ID below is optional. When it is set, Google
 * issues tokens for that client (this is what Google recommends, and it is
 * needed if you ever want to verify the user on a server). Leave it empty and
 * sign-in still works with the Android client alone.
 */
export const GOOGLE_WEB_CLIENT_ID = '';

/** The only Drive permission requested: the hidden per-app data folder. */
export const DRIVE_APPDATA_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';

/** Fixed name, so every backup overwrites the previous one. */
export const BACKUP_FILE_NAME = 'haziribook-backup.json';
