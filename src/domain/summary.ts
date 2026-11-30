import { get } from '../db/client';
import type { Worker, WorkerSummary } from '../types';
import { getWorker, listWorkers } from '../services/workers';
import { totalAdvances } from '../services/advances';
import { totalPayments } from '../services/payments';
import { earnedWage, pendingBalance } from './wages';

export type Range = { from?: string; to?: string };

function attendanceCounts(workerId: number, range: Range, siteId?: number | null) {
  const params: Array<string | number> = [workerId];
  let where = 'worker_id = ?';
  if (range.from) {
    where += ' AND date >= ?';
    params.push(range.from);
  }
  if (range.to) {
    where += ' AND date <= ?';
    params.push(range.to);
  }
  if (siteId) {
    where += ' AND site_id = ?';
    params.push(siteId);
  }

  const row = get<{ present: number | null; half: number | null; absent: number | null }>(
    `SELECT
       SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) AS present,
       SUM(CASE WHEN status = 'half_day' THEN 1 ELSE 0 END) AS half,
       SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) AS absent
     FROM attendance WHERE ${where}`,
    params
  );

  return {
    presentDays: row?.present ?? 0,
    halfDays: row?.half ?? 0,
    absentDays: row?.absent ?? 0,
  };
}

export function summarizeWorker(worker: Worker, range: Range = {}, siteId?: number | null): WorkerSummary {
  const counts = attendanceCounts(worker.id, range, siteId);
  const earned = earnedWage(counts, worker.daily_rate);
  const advances = siteId ? 0 : totalAdvances(worker.id, range.from, range.to);
  const payments = siteId ? 0 : totalPayments(worker.id, range.from, range.to);

  return {
    worker,
    presentDays: counts.presentDays,
    halfDays: counts.halfDays,
    absentDays: counts.absentDays,
    earned,
    advances,
    payments,
    pending: pendingBalance(earned, advances, payments),
  };
}

export function getWorkerSummary(
  workerId: number,
  range: Range = {},
  siteId?: number | null
): WorkerSummary | null {
  const worker = getWorker(workerId);
  return worker ? summarizeWorker(worker, range, siteId) : null;
}

export function getSummaries(options: { range?: Range; activeOnly?: boolean } = {}): WorkerSummary[] {
  const range = options.range ?? {};
  return listWorkers({ activeOnly: options.activeOnly }).map((worker) => summarizeWorker(worker, range));
}

/** Total pending wages across everybody — the dashboard number. */
export function totalPendingWages(): number {
  return getSummaries().reduce((sum, row) => sum + row.pending, 0);
}

/** First recorded attendance date, used as "all time" start for a worker. */
export function firstAttendanceDate(workerId: number): string | null {
  const row = get<{ first: string | null }>('SELECT MIN(date) AS first FROM attendance WHERE worker_id = ?', [
    workerId,
  ]);
  return row?.first ?? null;
}
