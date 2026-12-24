import type { Product } from './product';

type Expiring = Pick<Product, 'expirationDate'>;

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

export const EXPIRING_SOON_DAYS = 10;

// How far ahead an expiration date can be entered.
const MAX_EXPIRATION_YEARS = 10;

export type ExpirationLevel = 'expired' | 'soon' | 'ok';

export interface ExpirationStatus {
  level: ExpirationLevel;
  // Negative when the product has already expired.
  daysLeft: number;
}

function parseCalendarDate(isoDate: string): number {
  const [year, month, day] = isoDate.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

// Both dates are reduced to a calendar day first, so the result does not
// depend on the time of day or the time zone of the device.
export function daysUntilExpiration(product: Expiring, now: Date): number {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const expiration = parseCalendarDate(product.expirationDate);
  return Math.round((expiration - today) / MILLISECONDS_PER_DAY);
}

export function expirationStatus(
  product: Expiring,
  now: Date
): ExpirationStatus {
  const daysLeft = daysUntilExpiration(product, now);

  if (daysLeft < 0) return { level: 'expired', daysLeft };
  if (daysLeft <= EXPIRING_SOON_DAYS) return { level: 'soon', daysLeft };
  return { level: 'ok', daysLeft };
}

export type ExpiryWarning = 'expired' | 'today';

// What the add form tells about the date typed: it never blocks, it only warns
// of a likely typing mistake. `null` is no date yet, or one for later.
export function expiryWarning(
  expirationDate: string | null,
  now: Date
): ExpiryWarning | null {
  if (expirationDate === null) return null;
  const today = toIsoDate(now);
  if (expirationDate < today) return 'expired';
  return expirationDate === today ? 'today' : null;
}

// A date as `YYYY-MM-DD`, in the device's calendar.
export function toIsoDate(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// The latest date the add form accepts, as `YYYY-MM-DD`: today plus ten years.
// A 29 February falls back to the 28th when the later year has no such day.
export function latestExpirationDate(now: Date): string {
  const year = now.getFullYear() + MAX_EXPIRATION_YEARS;
  const month = now.getMonth();
  const lastDayOfMonth = new Date(year, month + 1, 0).getDate();
  const day = Math.min(now.getDate(), lastDayOfMonth);
  return toIsoDate(new Date(year, month, day));
}
