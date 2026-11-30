import { all, get, run } from '../db/client';
import { todayISO } from '../domain/date';
import type { Worker } from '../types';

export type WorkerInput = {
  name: string;
  phone: string | null;
  daily_rate: number;
  photo_uri: string | null;
};

export function listWorkers(options: { search?: string; activeOnly?: boolean } = {}): Worker[] {
  const clauses: string[] = [];
  const params: Array<string | number> = [];

  if (options.activeOnly) clauses.push('is_active = 1');
  if (options.search && options.search.trim()) {
    clauses.push("(name LIKE ? OR IFNULL(phone, '') LIKE ?)");
    const like = `%${options.search.trim()}%`;
    params.push(like, like);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  return all<Worker>(`SELECT * FROM workers ${where} ORDER BY is_active DESC, name COLLATE NOCASE ASC`, params);
}

export function getWorker(id: number): Worker | null {
  return get<Worker>('SELECT * FROM workers WHERE id = ?', [id]);
}

export function createWorker(input: WorkerInput): number {
  const result = run(
    'INSERT INTO workers (name, phone, daily_rate, photo_uri, is_active, created_at) VALUES (?, ?, ?, ?, 1, ?)',
    [input.name.trim(), input.phone, input.daily_rate, input.photo_uri, todayISO()]
  );
  return Number(result.lastInsertRowId);
}

export function updateWorker(id: number, input: WorkerInput): void {
  run('UPDATE workers SET name = ?, phone = ?, daily_rate = ?, photo_uri = ? WHERE id = ?', [
    input.name.trim(),
    input.phone,
    input.daily_rate,
    input.photo_uri,
    id,
  ]);
}

export function setWorkerActive(id: number, active: boolean): void {
  run('UPDATE workers SET is_active = ? WHERE id = ?', [active ? 1 : 0, id]);
}

/** Attendance, advances and payments are removed by the FK cascade. */
export function deleteWorker(id: number): void {
  run('DELETE FROM workers WHERE id = ?', [id]);
}
