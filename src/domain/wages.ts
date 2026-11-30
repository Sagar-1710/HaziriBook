import { roundMoney } from './money';

export type StatusCounts = {
  presentDays: number;
  halfDays: number;
  absentDays: number;
};

/**
 * Core wage rule:
 *   earned = present days x daily rate + half days x daily rate / 2
 */
export function earnedWage(counts: StatusCounts, dailyRate: number): number {
  return roundMoney(counts.presentDays * dailyRate + (counts.halfDays * dailyRate) / 2);
}

/** The one place the pending balance rule lives. */
export function pendingBalance(earned: number, advances: number, payments: number): number {
  return roundMoney(earned - advances - payments);
}
