import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { productErrorCode } from '../../domain/repository/ProductRepositoryError';
import { useProducts } from '../../state/ProductsProvider';
import { removeLoadedStrings } from '../strings';

import type { ProductErrorCode } from '../../domain/repository/ProductRepositoryError';

// After the server fails, the action stays off for a while: sending again at
// once would run into the same limit.
export const SERVER_COOLDOWN_MS = 10000;

type Phase =
  | { step: 'idle' }
  | { step: 'confirming'; productIds: string[]; hasMorePages: boolean }
  | { step: 'removing'; removed: number; total: number };

type Failure = { code: ProductErrorCode; removed: number; total: number };
type Toast = { message: string; id: number };

// "Eliminar productos": removes the expired products that are on screen. It
// asks first, removes in steps showing how far it got, and says how it went.
// A retry is choosing the action again, over what is left on screen.
export function useRemoveLoadedExpired() {
  const { expired, removeExpiredProducts } = useProducts();
  const [phase, setPhase] = useState<Phase>({ step: 'idle' });
  const [failure, setFailure] = useState<Failure | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [isCoolingDown, setIsCoolingDown] = useState(false);
  const cooldownTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopCooldown = useCallback(() => {
    if (cooldownTimer.current) clearTimeout(cooldownTimer.current);
    cooldownTimer.current = null;
    setIsCoolingDown(false);
  }, []);
  useEffect(() => stopCooldown, [stopCooldown]);

  // What went wrong is about what the user just tried: it does not outlive
  // the tab. A removal already running keeps going.
  useFocusEffect(
    useCallback(
      () => () => {
        setFailure(null);
        setToast(null);
        stopCooldown();
      },
      [stopCooldown]
    )
  );

  const startCooldown = useCallback(() => {
    if (cooldownTimer.current) clearTimeout(cooldownTimer.current);
    setIsCoolingDown(true);
    cooldownTimer.current = setTimeout(
      () => setIsCoolingDown(false),
      SERVER_COOLDOWN_MS
    );
  }, []);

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

  const confirm = useCallback(async () => {
    if (phase.step !== 'confirming') return;
    const { productIds, hasMorePages } = phase;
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
      setFailure({ code, removed: removedSoFar, total });
      if (code === 'server') startCooldown();
    } finally {
      setPhase({ step: 'idle' });
    }
  }, [phase, removeExpiredProducts, startCooldown]);

  const hideToast = useCallback(() => setToast(null), []);

  const isBusy = phase.step !== 'idle';
  const canStart =
    expired.status === 'ready' &&
    expired.products.length > 0 &&
    !isBusy &&
    !isCoolingDown;

  return {
    phase,
    failure,
    toast,
    isBusy,
    isCoolingDown,
    // The wait that has just started, for the banner; null once it is over.
    // It is a fixed number on purpose: a ticking one would be announced by the
    // screen reader every second.
    retryAfterSeconds: isCoolingDown ? SERVER_COOLDOWN_MS / 1000 : null,
    canStart,
    ask,
    cancel,
    confirm,
    hideToast,
  };
}
