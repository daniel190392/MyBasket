import { groupByExpiration } from '../domain/actions/productList';
import { homeStrings } from './strings';

import type { Product } from '../domain/product/product';

export type ProductSection = {
  title: string;
  data: Product[];
};

export type ProductLocation = {
  sectionIndex: number;
  itemIndex: number;
};

// Where the list shows a product, for scrolling to it; `null` when it is not
// there (not loaded yet, or left out by the filter).
export function locateProduct(
  sections: ProductSection[],
  productId: string
): ProductLocation | null {
  for (const [sectionIndex, section] of sections.entries()) {
    const itemIndex = section.data.findIndex(({ id }) => id === productId);
    if (itemIndex !== -1) return { sectionIndex, itemIndex };
  }
  return null;
}

// The pantry shows only what can still be used. A section without products is
// left out, header included.
export function productSections(
  products: Product[],
  now: Date
): ProductSection[] {
  // The expired products have a tab of their own: the repository does not
  // list them here, and one that crosses midnight leaves at the next load.
  const { expiringSoon, rest } = groupByExpiration(products, now);

  return [
    { title: homeStrings.expiringSoonSection, data: expiringSoon },
    { title: homeStrings.restSection, data: rest },
  ].filter((section) => section.data.length > 0);
}

// Products come ordered by expiration date, so while pages remain only the
// last section can still grow; the others are already complete. This holds
// for the pantry list (`scope: current`, ascending); it would not for a list
// that comes the other way, like the expired one.
export function isSectionIncomplete(
  sections: ProductSection[],
  sectionIndex: number,
  hasMorePages: boolean
): boolean {
  return hasMorePages && sectionIndex === sections.length - 1;
}
