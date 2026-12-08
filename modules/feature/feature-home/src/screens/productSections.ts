import { groupByExpiration } from '../domain/actions/productList';
import { homeStrings } from './strings';

import type { Product } from '../domain/product/product';

export type ProductSection = {
  title: string;
  data: Product[];
};

// A section without products is left out, header included.
export function productSections(
  products: Product[],
  now: Date
): ProductSection[] {
  const { expired, expiringSoon, rest } = groupByExpiration(products, now);

  return [
    { title: homeStrings.expiredSection, data: expired },
    { title: homeStrings.expiringSoonSection, data: expiringSoon },
    { title: homeStrings.restSection, data: rest },
  ].filter((section) => section.data.length > 0);
}
