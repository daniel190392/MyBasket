import { expirationBadge, quantityUnitLabel } from '../productLabels';
import { unitsWord } from '../strings';
import { favoritesTabStrings } from './strings';

import type { Favorite } from '../../domain/product/favorite';
import type { ExpirationBadge } from '../productLabels';

// The one badge of a favorite: expired, then without stock, then how close the
// nearest expiration is.
export function favoriteBadge(
  { isExpired, totalStock, nearestExpiration }: Favorite,
  now: Date
): ExpirationBadge {
  if (isExpired) {
    return {
      title: favoritesTabStrings.expired,
      variant: 'danger',
      icon: 'alertTriangle',
    };
  }
  if (totalStock === 0 || !nearestExpiration) {
    return {
      title: favoritesTabStrings.noStock,
      variant: 'neutral',
      icon: 'minus',
    };
  }
  return expirationBadge({ expirationDate: nearestExpiration }, now);
}

// "Botella · 1 l", or nothing when neither is known.
function presentation({ packaging, content }: Favorite): string {
  const parts: string[] = [];
  if (packaging) {
    const word = quantityUnitLabel({ count: 1, packaging }, 1);
    parts.push(word.charAt(0).toUpperCase() + word.slice(1));
  }
  if (content) parts.push(`${content.size} ${content.unit}`);
  return parts.join(' · ');
}

export function favoriteDetailLine(favorite: Favorite): string {
  return [
    presentation(favorite),
    favoritesTabStrings.stock(favorite.totalStock),
  ]
    .filter(Boolean)
    .join(' · ');
}

// The whole state in one sentence, for the screen reader.
export function favoriteSpokenLabel(favorite: Favorite, now: Date): string {
  const { name, totalStock } = favorite;
  const badge = favoriteBadge(favorite, now).title;
  return [
    name,
    presentation(favorite).replace(' · ', ' '),
    totalStock > 0 ? `${totalStock} ${unitsWord(totalStock)}` : '',
    badge.charAt(0).toLowerCase() + badge.slice(1),
    favoritesTabStrings.spokenFavorite,
  ]
    .filter(Boolean)
    .join(', ');
}
