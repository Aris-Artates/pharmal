import type { Medicine } from './schemas.ts';

// How prices, dates and page addresses are worded, shared so the app and the portal never disagree.

const DAY = 24 * 60 * 60 * 1000;

/** After this many days a price may be wrong, so both apps point it out. */
export const STALE_AFTER_DAYS = 30;

export function formatMoney(amount: number, currency: string, decimals = 2): string {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}

/** "₱5.40 per tablet". Tiny amounts, such as one ml of syrup, get a third decimal. */
export function formatUnitPrice(unitPrice: number, currency: string, unit: string): string {
  return `${formatMoney(unitPrice, currency, unitPrice < 0.1 ? 3 : 2)} per ${unit}`;
}

/** "20 tablets", "1 inhaler", "100 ml" */
export function formatPack(units: number, unit: string): string {
  const isMeasure = unit === 'ml' || unit === 'g';
  return `${units} ${unit}${units === 1 || isMeasure ? '' : 's'}`;
}

export function ageInDays(date: string, now = Date.now()): number {
  return Math.max(0, Math.floor((now - Date.parse(date)) / DAY));
}

export function formatAge(date: string, now = Date.now()): string {
  const days = ageInDays(date, now);
  if (days === 0) return 'today';
  return days === 1 ? 'yesterday' : `${days} days ago`;
}

/** "ibuprofen-200-mg-capsule", for page addresses that people can read and share. */
export function medicineSlug({ name, strength, form }: Pick<Medicine, 'name' | 'strength' | 'form'>): string {
  return `${name} ${strength} ${form}`
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, '-')
    .replace(/^-|-$/g, '');
}
