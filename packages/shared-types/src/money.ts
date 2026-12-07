import { CURRENCY, type Currency } from './domain.ts';

export type VatSplit = {
  grossPence: number;
  netPence: number;
  vatPence: number;
  vatRateBps: number;
  currency: Currency;
};

/**
 * Split a VAT-inclusive gross amount into net and VAT.
 * Half-up rounding for non-negative integers, as specified in the database design.
 */
export function splitGrossVat(
  grossPence: number,
  vatRateBps: number,
): VatSplit {
  if (!Number.isInteger(grossPence) || grossPence < 0) {
    throw new Error(
      'Gross amount must be a non-negative whole number of pence.',
    );
  }
  if (!Number.isInteger(vatRateBps) || vatRateBps < 0 || vatRateBps > 10000) {
    throw new Error(
      'VAT rate must be a whole number of basis points from 0 to 10000.',
    );
  }
  const divisor = 10000 + vatRateBps;
  const netPence = Math.floor(
    (grossPence * 10000 + Math.floor(divisor / 2)) / divisor,
  );
  return {
    grossPence,
    netPence,
    vatPence: grossPence - netPence,
    vatRateBps,
    currency: CURRENCY,
  };
}

export function formatPence(pence: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
  }).format(pence / 100);
}

export function formatVatRate(vatRateBps: number): string {
  const percent = vatRateBps / 100;
  return `${new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 }).format(percent)}% VAT`;
}

export function parsePoundsToPence(value: string): number | null {
  const trimmed = value.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  const [whole, fraction = ''] = trimmed.split('.');
  if (whole === undefined) return null;
  const pence = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(pence)) return null;
  return pence;
}

export function formatPoundsInput(pence: number): string {
  return (pence / 100).toFixed(2);
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  if (rest === 0) return hours === 1 ? '1 hour' : `${hours} hours`;
  return `${hours} hr ${rest} min`;
}
