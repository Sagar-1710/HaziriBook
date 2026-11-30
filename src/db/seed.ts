import { run, transaction } from './client';

/** Used by Settings -> "Erase all data". */
export function clearAllData(): void {
  transaction(() => {
    run('DELETE FROM attendance');
    run('DELETE FROM advances');
    run('DELETE FROM payments');
    run('DELETE FROM workers');
    run('DELETE FROM sites');
    run('DELETE FROM settings');
  });
}
