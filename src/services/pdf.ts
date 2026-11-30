import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import { formatDateLong } from '../domain/format';
import { formatMoney } from '../domain/money';
import type { Language, TranslationKey } from '../i18n/translations';
import type { Report } from './reports';

type Translate = (key: TranslationKey, vars?: Record<string, string | number>) => string;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildReportHtml(options: {
  report: Report;
  t: Translate;
  language: Language;
  months: string[];
  currency: string;
}): string {
  const { report, t, months, currency } = options;
  const money = (value: number) => escapeHtml(formatMoney(value, currency));
  const period = t('reportsPdfPeriod', {
    from: formatDateLong(report.from, months),
    to: formatDateLong(report.to, months),
  });
  const siteLine = report.siteName ? `<p class="meta">${escapeHtml(t('reportsPdfSite', { site: report.siteName }))}</p>` : '';
  const generated = t('reportsPdfGenerated', { date: formatDateLong(new Date().toISOString().slice(0, 10), months) });

  const siteMode = Boolean(report.siteId);
  const head = siteMode
    ? `<th>${escapeHtml(t('reportsPdfWorker'))}</th><th>${escapeHtml(t('reportsPdfDays'))}</th><th class="num">${escapeHtml(
        t('reportsPdfEarned')
      )}</th>`
    : `<th>${escapeHtml(t('reportsPdfWorker'))}</th><th>${escapeHtml(t('reportsPdfDays'))}</th><th class="num">${escapeHtml(
        t('reportsPdfEarned')
      )}</th><th class="num">${escapeHtml(t('reportsPdfAdvances'))}</th><th class="num">${escapeHtml(
        t('reportsPdfPaid')
      )}</th><th class="num">${escapeHtml(t('reportsPdfPending'))}</th>`;

  const body = report.rows
    .map((row) => {
      const days = `${row.presentDays} / ${row.halfDays}`;
      if (siteMode) {
        return `<tr><td>${escapeHtml(row.name)}</td><td>${days}</td><td class="num">${money(row.earned)}</td></tr>`;
      }
      return `<tr><td>${escapeHtml(row.name)}</td><td>${days}</td><td class="num">${money(row.earned)}</td><td class="num">${money(
        row.advances
      )}</td><td class="num">${money(row.payments)}</td><td class="num">${money(row.pending)}</td></tr>`;
    })
    .join('');

  const totalCells = siteMode
    ? `<td>${escapeHtml(t('reportsPdfTotal'))}</td><td></td><td class="num">${money(report.totals.earned)}</td>`
    : `<td>${escapeHtml(t('reportsPdfTotal'))}</td><td></td><td class="num">${money(
        report.totals.earned
      )}</td><td class="num">${money(report.totals.advances)}</td><td class="num">${money(
        report.totals.payments
      )}</td><td class="num">${money(report.totals.pending)}</td>`;

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8" />
<style>
  body { font-family: -apple-system, "Noto Sans", "Segoe UI", Roboto, sans-serif; color: #12213A; padding: 24px; }
  h1 { font-size: 22px; margin: 0 0 4px; color: #0F4C81; }
  .meta { margin: 2px 0; font-size: 12px; color: #5B6B85; }
  table { width: 100%; border-collapse: collapse; margin-top: 18px; font-size: 12px; }
  th { text-align: left; background: #E9F0F9; padding: 8px; border-bottom: 2px solid #0F4C81; }
  td { padding: 8px; border-bottom: 1px solid #DDE6F2; }
  .num { text-align: right; }
  tfoot td { font-weight: 700; border-top: 2px solid #0F4C81; }
  .note { margin-top: 16px; font-size: 11px; color: #5B6B85; }
  .footer { margin-top: 24px; font-size: 10px; color: #7C8AA0; }
</style></head>
<body>
  <h1>${escapeHtml(t('reportsPdfTitle'))}</h1>
  <p class="meta">${escapeHtml(period)}</p>
  ${siteLine}
  <table>
    <thead><tr>${head}</tr></thead>
    <tbody>${body}</tbody>
    <tfoot><tr>${totalCells}</tr></tfoot>
  </table>
  ${siteMode ? `<p class="note">${escapeHtml(t('reportsPdfSiteNote'))}</p>` : ''}
  <p class="footer">${escapeHtml(generated)}</p>
</body></html>`;
}

const RENDER_TIMEOUT_MS = 20_000;
const SHARED_PDF_NAME = 'haziribook-report.pdf';

type RenderedPdf = { uri: string; base64: string | null };

/** Resolves with the rendered PDF, or rejects with `pdf-timeout` if Android's render stalls. */
function renderPdfOnce(html: string): Promise<RenderedPdf> {
  return new Promise<RenderedPdf>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('pdf-timeout')), RENDER_TIMEOUT_MS);
    Print.printToFileAsync({ html, base64: true }).then(
      ({ uri, base64 }) => {
        clearTimeout(timer);
        resolve({ uri, base64: base64 ?? null });
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error('pdf-failed'));
      }
    );
  });
}

/**
 * expo-print on Android can drop a render when its WebView is collected mid-write
 * (expo/expo#52422), so a single retry saves most exports. A stall is not retried.
 */
async function renderPdf(html: string): Promise<RenderedPdf> {
  try {
    return await renderPdfOnce(html);
  } catch (error) {
    if (error instanceof Error && error.message === 'pdf-timeout') throw error;
    return await renderPdfOnce(html);
  }
}

/**
 * The share sheet only accepts files inside the app's own folders; the path expo-print
 * returns is outside them on some Android builds and is rejected with
 * "Not allowed to read file under given URL", so the PDF is written again into the cache.
 */
async function stagePdfForSharing(pdf: RenderedPdf): Promise<string> {
  const target = new File(Paths.cache, SHARED_PDF_NAME);
  try {
    if (pdf.base64) {
      target.create({ overwrite: true, intermediates: true });
      await target.write(pdf.base64, { encoding: 'base64' });
    } else {
      await new File(pdf.uri).copy(target, { overwrite: true });
    }
    return target.uri;
  } catch {
    // Fall back to the render output so the export still has something to share.
    return pdf.uri;
  }
}

/** Renders the report to a PDF file and opens the share sheet (WhatsApp, etc). */
export async function exportAndShareReport(html: string, title: string): Promise<void> {
  let pdf: RenderedPdf;
  try {
    pdf = await renderPdf(html);
  } catch (error) {
    // A stalled render would otherwise leave the button spinning forever.
    if (error instanceof Error && error.message === 'pdf-timeout') {
      await Print.printAsync({ html });
      return;
    }
    throw error;
  }

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(await stagePdfForSharing(pdf), {
      mimeType: 'application/pdf',
      dialogTitle: title,
      UTI: 'com.adobe.pdf',
    });
    return;
  }

  // No share sheet on this device (for example web): the print dialog can still save the PDF.
  await Print.printAsync({ html });
}
