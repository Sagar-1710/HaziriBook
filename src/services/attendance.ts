import { all, get, run } from '../db/client';
import { todayISO } from '../domain/date';
import type { Attendance, AttendanceStatus } from '../types';

export type AttendanceRow = Attendance & { site_name: string | null };

export type DayCounts = {
  present: number;
  half_day: number;
  absent: number;
};

/**
 * Saves the day for one worker. The UNIQUE(worker_id, date) constraint plus
 * this upsert means marking the same day twice updates the existing row
 * instead of creating a duplicate.
 */
export function setAttendance(input: {
  worker_id: number;
  date: string;
  status: AttendanceStatus;
  site_id: number | null;
  note?: string | null;
}): void {
  // Attendance is only history: a day that has not happened yet can never be marked,
  // while any earlier day can still be filled in later.
  if (input.date > todayISO()) return;
  run(
    `INSERT INTO attendance (worker_id, date, status, site_id, note)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (worker_id, date) DO UPDATE SET
       status = excluded.status,
       site_id = excluded.site_id,
       note = excluded.note`,
    [input.worker_id, input.date, input.status, input.site_id, input.note ?? null]
  );
}

export function getAttendanceForDate(date: string): AttendanceRow[] {
  return all<AttendanceRow>(
    `SELECT a.*, s.name AS site_name
     FROM attendance a
     LEFT JOIN sites s ON s.id = a.site_id
     WHERE a.date = ?
     ORDER BY a.worker_id ASC`,
    [date]
  );
}

export function getAttendanceForWorker(workerId: number, from?: string, to?: string): AttendanceRow[] {
  const params: Array<string | number> = [workerId];
  let range = '';
  if (from) {
    range += ' AND a.date >= ?';
    params.push(from);
  }
  if (to) {
    range += ' AND a.date <= ?';
    params.push(to);
  }
  return all<AttendanceRow>(
    `SELECT a.*, s.name AS site_name
     FROM attendance a
     LEFT JOIN sites s ON s.id = a.site_id
     WHERE a.worker_id = ?${range}
     ORDER BY a.date DESC`,
    params
  );
}

export function countByStatus(date: string): DayCounts {
  const rows = all<{ status: AttendanceStatus; n: number }>(
    'SELECT status, COUNT(*) AS n FROM attendance WHERE date = ? GROUP BY status',
    [date]
  );
  const counts: DayCounts = { present: 0, half_day: 0, absent: 0 };
  for (const row of rows) {
    if (row.status === 'present') counts.present = row.n;
    else if (row.status === 'half_day') counts.half_day = row.n;
    else counts.absent = row.n;
  }
  return counts;
}

export function getMarkedCount(date: string): number {
  const row = get<{ n: number }>('SELECT COUNT(*) AS n FROM attendance WHERE date = ?', [date]);
  return row?.n ?? 0;
}
