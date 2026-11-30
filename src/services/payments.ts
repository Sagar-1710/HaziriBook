import { all, get, run } from '../db/client';
import type { Payment } from '../types';

export function listPayments(workerId: number, from?: string, to?: string): Payment[] {
  const params: Array<string | number> = [workerId];
  let range = '';
  if (from) {
    range += ' AND date >= ?';
    params.push(from);
  }
  if (to) {
    range += ' AND date <= ?';
    params.push(to);
  }
  return all<Payment>(`SELECT * FROM payments WHERE worker_id = ?${range} ORDER BY date DESC, id DESC`, params);
}

export function addPayment(input: {
  worker_id: number;
  amount: number;
  date: string;
  period_from: string | null;
  period_to: string | null;
  note: string | null;
}): number {
  const result = run(
    'INSERT INTO payments (worker_id, amount, date, period_from, period_to, note) VALUES (?, ?, ?, ?, ?, ?)',
    [input.worker_id, input.amount, input.date, input.period_from, input.period_to, input.note]
  );
  return Number(result.lastInsertRowId);
}

export function deletePayment(id: number): void {
  run('DELETE FROM payments WHERE id = ?', [id]);
}

export function totalPayments(workerId: number, from?: string, to?: string): number {
  const params: Array<string | number> = [workerId];
  let range = '';
  if (from) {
    range += ' AND date >= ?';
    params.push(from);
  }
  if (to) {
    range += ' AND date <= ?';
    params.push(to);
  }
  const row = get<{ total: number | null }>(
    `SELECT SUM(amount) AS total FROM payments WHERE worker_id = ?${range}`,
    params
  );
  return row?.total ?? 0;
}
