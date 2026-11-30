import { listWorkers } from './workers';
import { getSite } from './sites';
import { summarizeWorker } from '../domain/summary';

export type ReportRow = {
  workerId: number;
  name: string;
  presentDays: number;
  halfDays: number;
  earned: number;
  advances: number;
  payments: number;
  pending: number;
};

export type Report = {
  from: string;
  to: string;
  siteId: number | null;
  siteName: string | null;
  rows: ReportRow[];
  totals: {
    earned: number;
    advances: number;
    payments: number;
    pending: number;
    presentDays: number;
    halfDays: number;
  };
};

export function buildReport(input: { from: string; to: string; siteId?: number | null }): Report {
  const siteId = input.siteId ?? null;
  const rows: ReportRow[] = [];

  for (const worker of listWorkers()) {
    const summary = summarizeWorker(worker, { from: input.from, to: input.to }, siteId);
    const hasActivity =
      summary.presentDays > 0 || summary.halfDays > 0 || summary.advances > 0 || summary.payments > 0;
    if (!hasActivity) continue;

    rows.push({
      workerId: worker.id,
      name: worker.name,
      presentDays: summary.presentDays,
      halfDays: summary.halfDays,
      earned: summary.earned,
      advances: summary.advances,
      payments: summary.payments,
      pending: summary.pending,
    });
  }

  const totals = rows.reduce(
    (acc, row) => ({
      earned: acc.earned + row.earned,
      advances: acc.advances + row.advances,
      payments: acc.payments + row.payments,
      pending: acc.pending + row.pending,
      presentDays: acc.presentDays + row.presentDays,
      halfDays: acc.halfDays + row.halfDays,
    }),
    { earned: 0, advances: 0, payments: 0, pending: 0, presentDays: 0, halfDays: 0 }
  );

  return {
    from: input.from,
    to: input.to,
    siteId,
    siteName: siteId ? (getSite(siteId)?.name ?? null) : null,
    rows,
    totals,
  };
}
