import { get, run, transaction } from './client';

const SEED_FLAG = 'seeded_at';

/**
 * Sample data for testing. Runs once, on first launch of an empty database.
 * Indian names and realistic rates so the screens look like real usage.
 */
export function seedIfEmpty(): void {
  const flag = get<{ value: string }>('SELECT value FROM settings WHERE key = ?', [SEED_FLAG]);
  if (flag) return;
  const count = get<{ n: number }>('SELECT COUNT(*) AS n FROM workers');
  if ((count?.n ?? 0) > 0) {
    run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [SEED_FLAG, new Date().toISOString()]);
    return;
  }
  seedSampleData();
}

export function seedSampleData(): void {
  const today = new Date();
  const iso = (date: Date) => {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  };
  const daysAgo = (n: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() - n);
    return iso(d);
  };

  const workers: Array<[string, string, number]> = [
    ['Ramesh Kumar', '9876543210', 700],
    ['Suresh Patil', '9823456781', 650],
    ['Anil Jadhav', '9765432109', 800],
    ['Mahesh Yadav', '9700112233', 600],
    ['Sunita Devi', '9654321098', 550],
  ];

  transaction(() => {
    run('DELETE FROM attendance');
    run('DELETE FROM advances');
    run('DELETE FROM payments');
    run('DELETE FROM sites');
    run('DELETE FROM workers');

    run('INSERT INTO sites (name, location) VALUES (?, ?)', ['Site A – Bungalow', 'Kothrud']);
    run('INSERT INTO sites (name, location) VALUES (?, ?)', ['Site B – Shop', 'Hadapsar']);

    const workerIds: number[] = [];
    for (const [name, phone, rate] of workers) {
      const result = run(
        'INSERT INTO workers (name, phone, daily_rate, photo_uri, is_active, created_at) VALUES (?, ?, ?, ?, 1, ?)',
        [name, phone, rate, null, daysAgo(40)]
      );
      workerIds.push(Number(result.lastInsertRowId));
    }

    // Last 14 days of attendance. A small pattern makes the numbers easy to check.
    const pattern: Array<'present' | 'half_day' | 'absent'> = [
      'present',
      'present',
      'present',
      'half_day',
      'present',
      'absent',
      'present',
    ];
    workerIds.forEach((workerId, index) => {
      for (let day = 13; day >= 0; day -= 1) {
        const status = pattern[(day + index) % pattern.length] ?? 'present';
        const siteId = (day + index) % 2 === 0 ? 1 : 2;
        run('INSERT OR REPLACE INTO attendance (worker_id, date, status, site_id, note) VALUES (?, ?, ?, ?, NULL)', [
          workerId,
          daysAgo(day),
          status,
          siteId,
        ]);
      }
    });

    const firstWorker = workerIds[0];
    const secondWorker = workerIds[1];
    if (firstWorker) {
      run('INSERT INTO advances (worker_id, amount, date, note) VALUES (?, ?, ?, ?)', [
        firstWorker,
        1000,
        daysAgo(6),
        'Festival advance',
      ]);
    }
    if (secondWorker) {
      run('INSERT INTO payments (worker_id, amount, date, period_from, period_to, note) VALUES (?, ?, ?, ?, ?, ?)', [
        secondWorker,
        2000,
        daysAgo(3),
        daysAgo(13),
        daysAgo(7),
        'Part payment',
      ]);
    }

    run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [SEED_FLAG, new Date().toISOString()]);
  });
}

/** Used by Settings -> "Erase all data". */
export function clearAllData(): void {
  transaction(() => {
    run('DELETE FROM attendance');
    run('DELETE FROM advances');
    run('DELETE FROM payments');
    run('DELETE FROM workers');
    run('DELETE FROM sites');
    run('DELETE FROM settings');
    // Keep the flag so sample data is not seeded again on the next launch.
    run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [SEED_FLAG, new Date().toISOString()]);
  });
}
