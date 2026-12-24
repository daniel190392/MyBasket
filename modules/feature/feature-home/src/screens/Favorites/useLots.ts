import { useCallback, useEffect, useState } from 'react';

import { useFavorites } from '../../state/FavoritesProvider';

import type { Product } from '../../domain/product/product';

type Lots =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; lots: Product[] };

// The items of the product whose panel is open. Read each time it opens.
export function useLots(barcode: string | null) {
  const { listLots } = useFavorites();
  const [state, setState] = useState<Lots>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (barcode === null) return;
    let isStale = false;
    setState({ status: 'loading' });
    listLots(barcode).then(
      (lots) => !isStale && setState({ status: 'ready', lots }),
      () => !isStale && setState({ status: 'error' })
    );
    return () => {
      isStale = true;
    };
  }, [listLots, barcode, attempt]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);

  return { ...state, retry };
}
