import * as SQLite from 'expo-sqlite';

import type { Param } from '../types';

export const DB_NAME = 'haziribook.db';

let database: SQLite.SQLiteDatabase | null = null;

/**
 * Single connection for the whole app. Everything goes through this module,
 * so a future cloud-sync layer can wrap the same functions without any screen
 * changing.
 */
export function getDb(): SQLite.SQLiteDatabase {
  if (!database) {
    database = SQLite.openDatabaseSync(DB_NAME);
    database.execSync('PRAGMA journal_mode = WAL;');
    database.execSync('PRAGMA foreign_keys = ON;');
  }
  return database;
}

export function all<T>(sql: string, params: Param[] = []): T[] {
  return getDb().getAllSync<T>(sql, params);
}

export function get<T>(sql: string, params: Param[] = []): T | null {
  return getDb().getFirstSync<T>(sql, params) ?? null;
}

export function run(sql: string, params: Param[] = []): SQLite.SQLiteRunResult {
  return getDb().runSync(sql, params);
}

export function transaction(task: () => void): void {
  getDb().withTransactionSync(task);
}
