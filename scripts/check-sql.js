/* Dev check: applies src/db/schema.ts SQL to Node's built-in SQLite and
   exercises the queries the app relies on. */
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');

const schemaSource = fs.readFileSync('src/db/schema.ts', 'utf8');
const arraySource = schemaSource.slice(
  schemaSource.indexOf('MIGRATIONS: string[] = ['),
  schemaSource.indexOf('export function migrate')
);
const migrations = [...arraySource.matchAll(/`([\s\S]*?)`/g)].map((match) => match[1]);
if (migrations.length === 0) {
  console.error('could not read migration SQL');
  process.exit(1);
}

const db = new DatabaseSync(':memory:');
db.exec('PRAGMA foreign_keys = ON;');
for (const migration of migrations) {
  db.exec(migration);
}

const insertWorker = db.prepare(
  'INSERT INTO workers (name, phone, daily_rate, photo_uri, is_active, created_at) VALUES (?, ?, ?, ?, 1, ?)'
);
const workerId = Number(insertWorker.run('Ramesh', '999', 700, null, '2026-01-01').lastInsertRowid);

const upsert = db.prepare(`INSERT INTO attendance (worker_id, date, status, site_id, note)
  VALUES (?, ?, ?, ?, ?)
  ON CONFLICT (worker_id, date) DO UPDATE SET
    status = excluded.status, site_id = excluded.site_id, note = excluded.note`);

upsert.run(workerId, '2026-03-02', 'present', null, null);
upsert.run(workerId, '2026-03-02', 'half_day', null, null);

const rows = db.prepare('SELECT * FROM attendance WHERE worker_id = ?').all(workerId);
if (rows.length !== 1 || rows[0].status !== 'half_day') {
  console.error('upsert check failed', rows);
  process.exit(1);
}

db.prepare('INSERT INTO advances (worker_id, amount, date, note) VALUES (?, ?, ?, ?)').run(workerId, 100, '2026-03-03', null);
db.prepare(
  'INSERT INTO payments (worker_id, amount, date, period_from, period_to, note) VALUES (?, ?, ?, ?, ?, ?)'
).run(workerId, 250, '2026-03-04', '2026-03-01', '2026-03-03', null);

const counts = db
  .prepare(
    `SELECT
       SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) AS present,
       SUM(CASE WHEN status = 'half_day' THEN 1 ELSE 0 END) AS half,
       SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) AS absent
     FROM attendance WHERE worker_id = ? AND date >= ? AND date <= ?`
  )
  .get(workerId, '2026-03-01', '2026-03-31');

const earned = counts.present * 700 + (counts.half * 700) / 2;
const advances = db.prepare('SELECT SUM(amount) AS total FROM advances WHERE worker_id = ?').get(workerId).total;
const payments = db.prepare('SELECT SUM(amount) AS total FROM payments WHERE worker_id = ?').get(workerId).total;
const pending = earned - advances - payments;

if (earned !== 350 || pending !== 0) {
  console.error('balance check failed', { earned, advances, payments, pending });
  process.exit(1);
}

db.prepare('DELETE FROM workers WHERE id = ?').run(workerId);
const leftovers = ['attendance', 'advances', 'payments'].map(
  (table) => db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n
);
if (leftovers.some((n) => n !== 0)) {
  console.error('cascade delete failed', leftovers);
  process.exit(1);
}

console.log('SQL checks passed: migration, attendance upsert, wage maths, cascade delete.');
