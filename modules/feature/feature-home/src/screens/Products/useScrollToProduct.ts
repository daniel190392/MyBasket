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
const MAX_RETRIES = 5;

// Brings a product into view once, as soon as the list shows it. The list
// loads again after an add, so the product can arrive after the request.
export function useScrollToProduct(
  sections: ProductSection[],
  productId: string | null
) {
  const listRef = useRef<SectionList<Product, ProductSection>>(null);
  const scrolledTo = useRef<string | null>(null);
  const retries = useRef(0);
  const retryTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(
    () => () => {
      if (retryTimer.current !== undefined) clearTimeout(retryTimer.current);
    },
    []
  );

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
    retries.current = 0;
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
    if (retries.current >= MAX_RETRIES) return;
    retries.current += 1;
    retryTimer.current = setTimeout(() => scrollToProduct(false), RETRY_MS);
  };

  return { listRef, onScrollToIndexFailed };
}
