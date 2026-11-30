import { get, getDb } from './client';

/**
 * Migrations run in order and are tracked with SQLite's `user_version`.
 * Never edit a released migration: append a new one instead.
 */
const MIGRATIONS: string[] = [
  `
  CREATE TABLE IF NOT EXISTS workers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT,
    daily_rate REAL NOT NULL DEFAULT 0,
    photo_uri TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    location TEXT
  );

  CREATE TABLE IF NOT EXISTS attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    worker_id INTEGER NOT NULL REFERENCES workers(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('present', 'absent', 'half_day')),
    site_id INTEGER REFERENCES sites(id) ON DELETE SET NULL,
    note TEXT,
    UNIQUE (worker_id, date)
  );

  CREATE TABLE IF NOT EXISTS advances (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    worker_id INTEGER NOT NULL REFERENCES workers(id) ON DELETE CASCADE,
    amount REAL NOT NULL,
    date TEXT NOT NULL,
    note TEXT
  );

  CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    worker_id INTEGER NOT NULL REFERENCES workers(id) ON DELETE CASCADE,
    amount REAL NOT NULL,
    date TEXT NOT NULL,
    period_from TEXT,
    period_to TEXT,
    note TEXT
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance (date);
  CREATE INDEX IF NOT EXISTS idx_attendance_worker ON attendance (worker_id, date);
  CREATE INDEX IF NOT EXISTS idx_advances_worker ON advances (worker_id, date);
  CREATE INDEX IF NOT EXISTS idx_payments_worker ON payments (worker_id, date);
  `,
  `
  ALTER TABLE workers ADD COLUMN site_id INTEGER REFERENCES sites(id) ON DELETE SET NULL;
  CREATE INDEX IF NOT EXISTS idx_workers_site ON workers (site_id);
  `,
  `
  DROP INDEX IF EXISTS idx_workers_site;
  ALTER TABLE workers DROP COLUMN site_id;
  `,
];

export function migrate(): void {
  const db = getDb();
  const row = get<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;

  for (let version = current; version < MIGRATIONS.length; version += 1) {
    const script = MIGRATIONS[version];
    if (!script) continue;
    db.execSync(script);
    db.execSync(`PRAGMA user_version = ${version + 1}`);
  }
}
