import { run, transaction } from './client';

/** Used by Settings -> "Erase all data". */
export function clearAllData(): void {
  transaction(() => {
    run('DELETE FROM attendance');
    run('DELETE FROM advances');
    run('DELETE FROM payments');
    run('DELETE FROM workers');
    run('DELETE FROM sites');
    // Keep the linked Google account and last Drive backup timestamp across data resets;
    // users sign out explicitly via "Sign out".
    run("DELETE FROM settings WHERE key NOT IN ('google_email', 'cloud_last_backup')");
  });
}
