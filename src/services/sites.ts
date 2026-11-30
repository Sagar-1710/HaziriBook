import { all, get, run } from '../db/client';
import type { Site } from '../types';

export function listSites(): Site[] {
  return all<Site>('SELECT * FROM sites ORDER BY name COLLATE NOCASE ASC');
}

export function getSite(id: number): Site | null {
  return get<Site>('SELECT * FROM sites WHERE id = ?', [id]);
}

export function addSite(input: { name: string; location: string | null }): number {
  const result = run('INSERT INTO sites (name, location) VALUES (?, ?)', [input.name.trim(), input.location]);
  return Number(result.lastInsertRowId);
}

/** Attendance rows keep working: their site_id is set to NULL by the FK. */
export function deleteSite(id: number): void {
  run('DELETE FROM sites WHERE id = ?', [id]);
}
