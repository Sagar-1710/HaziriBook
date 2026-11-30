import { parseISO } from './date';

/** `2026-03-14` + English months -> `14 Mar 2026` */
export function formatDate(iso: string, months: string[]): string {
  const date = parseISO(iso);
  const month = months[date.getMonth()] ?? '';
  return `${date.getDate()} ${month.slice(0, 3)} ${date.getFullYear()}`;
}

/** `2026-03` + English months -> `March 2026` */
export function formatMonth(monthKey: string, months: string[]): string {
  const [year, month] = monthKey.split('-').map(Number);
  return `${months[(month ?? 1) - 1] ?? ''} ${year}`;
}

export function formatDateLong(iso: string, months: string[]): string {
  const date = parseISO(iso);
  return `${date.getDate()} ${months[date.getMonth()] ?? ''} ${date.getFullYear()}`;
}
