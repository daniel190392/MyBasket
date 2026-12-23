import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';

import type { Product } from '../domain/product/product';

// The date the expiration rules compare against. It is read again when the data
// changes and when the app comes back to the front, which may be another day;
// not on every render, so the list does not shift while scrolling.
export function useNow(products: Product[]): Date {
  const [resumeCount, setResumeCount] = useState(0);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setResumeCount((count) => count + 1);
    });
    return () => subscription.remove();
  }, []);

  // The dependencies are not read inside: they only ask for a new date.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => new Date(), [products, resumeCount]);
}
