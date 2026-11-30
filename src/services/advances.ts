import { all, get, run } from '../db/client';
import type { Advance } from '../types';

export function listAdvances(workerId: number, from?: string, to?: string): Advance[] {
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
  return all<Advance>(`SELECT * FROM advances WHERE worker_id = ?${range} ORDER BY date DESC, id DESC`, params);
}

export function addAdvance(input: {
  worker_id: number;
  amount: number;
  date: string;
  note: string | null;
}): number {
  const result = run('INSERT INTO advances (worker_id, amount, date, note) VALUES (?, ?, ?, ?)', [
    input.worker_id,
    input.amount,
    input.date,
    input.note,
  ]);
  return Number(result.lastInsertRowId);
}

export function deleteAdvance(id: number): void {
  run('DELETE FROM advances WHERE id = ?', [id]);
}

export function totalAdvances(workerId: number, from?: string, to?: string): number {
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
    `SELECT SUM(amount) AS total FROM advances WHERE worker_id = ?${range}`,
    params
  );
  return row?.total ?? 0;
}
