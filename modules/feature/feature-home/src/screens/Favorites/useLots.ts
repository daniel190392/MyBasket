import { useCallback, useEffect, useState } from 'react';

import { useFavorites } from '../../state/FavoritesProvider';

import type { Product } from '../../domain/product/product';

type Lots = { barcode?: string } & (
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; lots: Product[] }
);

// The items of the product whose panel is open. Read each time it opens.
export function useLots(barcode: string | null) {
  const { listLots } = useFavorites();
  const [state, setState] = useState<Lots>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (barcode === null) return;
    let isStale = false;
    setState({ status: 'loading', barcode });
    listLots(barcode).then(
      (lots) => !isStale && setState({ status: 'ready', lots, barcode }),
      () => !isStale && setState({ status: 'error', barcode })
    );
    return () => {
      isStale = true;
    };
  }, [listLots, barcode, attempt]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);

  // What was read for another product is never shown under this one.
  const current: Lots =
    state.barcode === barcode ? state : { status: 'loading' };

  return { ...current, retry };
}
