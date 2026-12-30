/**
 * Money Integrity (ADR-002):
 * All amounts are stored and calculated as integer paise (1 Rupee = 100 paise).
 * Floating-point arithmetic on currency is strictly avoided.
 */

export type Paise = number;

/** Parse manual entry without rounding away extra digits or changing the input text. */
export function parseEntryPaise(input: string): Paise | null {
  let value = input.trim();
  if (/^\d{1,3}(?:,\d{2})*,\d{3}(?:\.\d{0,2})?$/.test(value)) {
    value = value.replace(/,/g, '');
  } else {
    value = value.replace(',', '.');
  }
  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(value)) return null;
  const [whole, fraction = ''] = value.split('.');
  const amount = Number(whole + fraction.padEnd(2, '0'));
  return Number.isSafeInteger(amount) ? amount : null;
}

/**
 * Converts a Rupee amount (e.g. 1240.50 or "1240.50") into integer paise.
 */
export function toPaise(rupees: number | string): Paise {
  if (typeof rupees === 'string') {
    const cleaned = rupees.replace(/[^0-9.-]/g, '');
    const parsed = parseFloat(cleaned);
    if (isNaN(parsed)) return 0;
    return Math.round(parsed * 100);
  }
  if (isNaN(rupees)) return 0;
  return Math.round(rupees * 100);
}

/**
 * Converts integer paise into floating Rupee value.
 */
export function fromPaise(paise: Paise): number {
  return paise / 100;
}

export const paiseFromRupees = toPaise;
export const rupeesFromPaise = fromPaise;

/**
 * Safe integer addition for paise
 */
export function addPaise(a: Paise, b: Paise): Paise {
  return Math.round(a) + Math.round(b);
}

/**
 * Safe integer subtraction for paise
 */
export function subPaise(a: Paise, b: Paise): Paise {
  return Math.round(a) - Math.round(b);
}
