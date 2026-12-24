import { expirationStatus } from '../domain/product/expiration';
import { expirationLabels, packagingWord, unitsWord } from './strings';

import type { ExpirationLevel } from '../domain/product/expiration';
import type { Product, Quantity } from '../domain/product/product';
import type { PBadgeProps } from 'ui-components';

type Expiring = Pick<Product, 'expirationDate'>;

export type ExpirationBadge = Pick<PBadgeProps, 'title' | 'variant' | 'icon'>;

const DAYS_PER_MONTH = 30;
const TOMORROW_DAYS = 1;
// From this many days after the date, the exact number says nothing useful.
const LONG_EXPIRED_DAYS = 30;

const BADGE_LOOKS: Record<
  ExpirationLevel,
  Pick<PBadgeProps, 'variant' | 'icon'>
> = {
  expired: { variant: 'danger', icon: 'alertTriangle' },
  soon: { variant: 'warning', icon: 'clock' },
  ok: { variant: 'neutral' },
};

// "botellas · 1 l": what the count counts and, when known, what each holds.
// The count is a parameter because the edit mode shows it before saving.
export function quantityUnitLabel(
  { packaging, content }: Quantity,
  count: number
): string {
  const word = packaging ? packagingWord(count, packaging) : unitsWord(count);
  return content ? `${word} · ${content.size} ${content.unit}` : word;
}

// "2 botellas · 1 l": how many packages and, when known, what each holds.
export function quantityLabel(quantity: Quantity): string {
  return `${quantity.count} ${quantityUnitLabel(quantity, quantity.count)}`;
}

export function expirationLabel(product: Expiring, now: Date): string {
  const { daysLeft } = expirationStatus(product, now);

  if (daysLeft <= -LONG_EXPIRED_DAYS) return expirationLabels.expired;
  if (daysLeft < 0) return expirationLabels.expiredDaysAgo(-daysLeft);
  if (daysLeft === 0) return expirationLabels.today;
  if (daysLeft === TOMORROW_DAYS) return expirationLabels.tomorrow;
  if (daysLeft >= DAYS_PER_MONTH) {
    return expirationLabels.inMonths(Math.floor(daysLeft / DAYS_PER_MONTH));
  }
  return expirationLabels.inDays(daysLeft);
}

// What the badge of a product shows: its state is told by the icon, the weight
// of the fill and the text, not only by the color.
export function expirationBadge(product: Expiring, now: Date): ExpirationBadge {
  const { level } = expirationStatus(product, now);
  return { title: expirationLabel(product, now), ...BADGE_LOOKS[level] };
}
