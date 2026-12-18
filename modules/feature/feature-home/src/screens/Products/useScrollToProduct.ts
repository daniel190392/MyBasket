import { useEffect, useRef } from 'react';

import { locateProduct } from '../productSections';

import type { SectionList } from 'react-native';
import type { Product } from '../../domain/product/product';
import type { ProductSection } from '../productSections';

// Near the top, so the product is not behind the toast, which sits at the
// bottom.
const VIEW_POSITION = 0.2;
// Time for the rows around a jump to be measured before trying again.
const RETRY_MS = 100;

// Brings a product into view once, as soon as the list shows it. The list
// loads again after an add, so the product can arrive after the request.
export function useScrollToProduct(
  sections: ProductSection[],
  productId: string | null
) {
  const listRef = useRef<SectionList<Product, ProductSection>>(null);
  const scrolledTo = useRef<string | null>(null);

  const scrollToProduct = (animated: boolean) => {
    const location = productId && locateProduct(sections, productId);
    if (!location) return;
    listRef.current?.scrollToLocation({
      ...location,
      animated,
      viewPosition: VIEW_POSITION,
    });
  };

  useEffect(() => {
    if (productId === null) {
      scrolledTo.current = null;
      return;
    }
    if (scrolledTo.current === productId) return;
    if (!locateProduct(sections, productId)) return;
    scrolledTo.current = productId;
    scrollToProduct(true);
    // Only the list changing or the product to find should run it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId, sections]);

  // Rows far down are not measured: go to where they should be, then to the
  // row itself once it is rendered.
  const onScrollToIndexFailed = ({
    index,
    averageItemLength,
  }: {
    index: number;
    averageItemLength: number;
  }) => {
    listRef.current?.getScrollResponder()?.scrollTo({
      y: index * averageItemLength,
      animated: false,
    });
    setTimeout(() => scrollToProduct(false), RETRY_MS);
  };

  return { listRef, onScrollToIndexFailed };
}
