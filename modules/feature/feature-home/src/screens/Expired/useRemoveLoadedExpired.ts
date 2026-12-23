import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { productErrorCode } from '../../domain/repository/ProductRepositoryError';
import { useProducts } from '../../state/ProductsProvider';
import { removeLoadedStrings, submitErrorStrings } from '../strings';

import type { ProductErrorCode } from '../../domain/repository/ProductRepositoryError';

type Phase =
  | { step: 'idle' }
  | { step: 'confirming'; productIds: string[]; hasMorePages: boolean }
  | { step: 'removing'; removed: number; total: number };

type Failure = { code: ProductErrorCode; removed: number; total: number };
type Toast = { message: string; id: number };

// "Eliminar productos": removes the expired products that are on screen. It
// asks first, removes in steps showing how far it got, and says how it went.
// When it stops, the error dialog offers to retry over what is left on screen.
export function useRemoveLoadedExpired() {
  const { expired, removeExpiredProducts } = useProducts();
  const [phase, setPhase] = useState<Phase>({ step: 'idle' });
  const [failure, setFailure] = useState<Failure | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  // What went wrong is about what the user just tried: it does not outlive
  // the tab. A removal already running keeps going.
  useFocusEffect(
    useCallback(
      () => () => {
        setFailure(null);
        setToast(null);
      },
      []
    )
  );

  const ask = useCallback(() => {
    setFailure(null);
    setToast(null);
    setPhase({
      step: 'confirming',
      productIds: expired.products.map(({ id }) => id),
      hasMorePages: expired.hasMorePages,
    });
  }, [expired.products, expired.hasMorePages]);

  const cancel = useCallback(() => setPhase({ step: 'idle' }), []);

  const run = useCallback(
    async (productIds: string[], hasMorePages: boolean) => {
      const total = productIds.length;
      let removedSoFar = 0;
      setPhase({ step: 'removing', removed: 0, total });
      try {
        await removeExpiredProducts(productIds, (removed) => {
          removedSoFar = removed;
          setPhase({ step: 'removing', removed, total });
        });
        setToast((current) => ({
          message: removeLoadedStrings.removed(total, hasMorePages),
          id: (current?.id ?? 0) + 1,
        }));
      } catch (error) {
        const code = productErrorCode(error);
        if (code === 'not-found') {
          // Some were already gone: the list catches up and says why.
          setToast((current) => ({
            message: submitErrorStrings.notFound,
            id: (current?.id ?? 0) + 1,
          }));
          expired.refresh();
        } else {
          setFailure({ code, removed: removedSoFar, total });
        }
      } finally {
        setPhase({ step: 'idle' });
      }
    },
    [expired, removeExpiredProducts]
  );

  const confirm = useCallback(() => {
    if (phase.step !== 'confirming') return;
    return run(phase.productIds, phase.hasMorePages);
  }, [phase, run]);

  // Repeats the removal over what is still on screen, without asking again:
  // the user already said yes to this action.
  const retry = useCallback(() => {
    const { products, hasMorePages } = expired;
    setFailure(null);
    if (products.length === 0) return;
    return run(
      products.map(({ id }) => id),
      hasMorePages
    );
  }, [expired, run]);

  const dismissFailure = useCallback(() => setFailure(null), []);

  const hideToast = useCallback(() => setToast(null), []);

  const isBusy = phase.step !== 'idle';
  const canStart =
    expired.status === 'ready' && expired.products.length > 0 && !isBusy;

  return {
    phase,
    failure,
    toast,
    isBusy,
    canStart,
    ask,
    cancel,
    confirm,
    retry,
    dismissFailure,
    hideToast,
  };
}
