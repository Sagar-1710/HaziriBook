/**
 * Dates are stored as plain `YYYY-MM-DD` strings so they sort and compare
 * correctly in SQLite. All helpers work in the device's local time zone.
 */

const pad = (n: number) => String(n).padStart(2, '0');

export function toISO(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayISO(): string {
  return toISO(new Date());
}

export function parseISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map((part) => Number(part));
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function addDays(iso: string, days: number): string {
  const date = parseISO(iso);
  date.setDate(date.getDate() + days);
  return toISO(date);
}

export function addMonths(monthKey: string, months: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const date = new Date(y, (m ?? 1) - 1 + months, 1);
  return monthKeyOf(toISO(date));
}

/** `2026-03-14` -> `2026-03` */
export function monthKeyOf(iso: string): string {
  return iso.slice(0, 7);
}

export function startOfMonth(iso: string): string {
  return `${monthKeyOf(iso)}-01`;
}

export function endOfMonth(iso: string): string {
  const [y, m] = monthKeyOf(iso).split('-').map(Number);
  const lastDay = new Date(y, m ?? 1, 0).getDate();
  return `${monthKeyOf(iso)}-${pad(lastDay)}`;
}

/** Monday as the first day of the work week. */
export function startOfWeek(iso: string): string {
  const date = parseISO(iso);
  const offset = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - offset);
  return toISO(date);
}

export function daysInMonth(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m ?? 1, 0).getDate();
}

/** 0 = Monday ... 6 = Sunday */
export function weekdayIndexMondayFirst(iso: string): number {
  return (parseISO(iso).getDay() + 6) % 7;
}
