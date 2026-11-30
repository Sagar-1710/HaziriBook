/** Rounds to 2 decimals and drops a trailing `.00`. */
export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function groupIndian(integer: string): string {
  if (integer.length <= 3) return integer;
  const last3 = integer.slice(-3);
  const rest = integer.slice(0, -3);
  return `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${last3}`;
}

/** 1250.5 -> "1,250.5" (Indian digit grouping, no symbol). */
export function formatNumber(value: number): string {
  const rounded = roundMoney(value);
  const negative = rounded < 0;
  const [whole, fraction] = Math.abs(rounded).toFixed(2).split('.');
  const fractionText = fraction && fraction !== '00' ? `.${fraction.replace(/0$/, '')}` : '';
  return `${negative ? '-' : ''}${groupIndian(whole ?? '0')}${fractionText}`;
}

export function formatMoney(value: number, currencySymbol: string): string {
  const text = formatNumber(value);
  return text.startsWith('-') ? `-${currencySymbol}${text.slice(1)}` : `${currencySymbol}${text}`;
}

/** Parses free text typed by the user into a non-negative number. */
export function parseAmount(text: string): number {
  const cleaned = text.replace(/[^0-9.]/g, '');
  const value = Number(cleaned);
  return Number.isFinite(value) ? roundMoney(value) : 0;
}
