import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { productErrorCode } from '../../domain/repository/ProductRepositoryError';
import { useProducts } from '../../state/ProductsProvider';
import { expiredStrings, submitErrorStrings } from '../strings';

import type { Product } from '../../domain/product/product';
import type { ProductErrorCode } from '../../domain/repository/ProductRepositoryError';

type Toast = { message: string; id: number };

// Removing an expired product: ask first, then remove, then say how it went.
export function useExpiredRemoval() {
  const { expired, removeExpiredProduct } = useProducts();
  const [pendingProduct, setPendingProduct] = useState<Product | null>(null);
  // The product whose removal failed, so "Reintentar" can repeat it.
  const [failedProduct, setFailedProduct] = useState<Product | null>(null);
  const [failureCode, setFailureCode] = useState<ProductErrorCode | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);

  // The failure is about what the user just tried: it does not outlive the tab.
  useFocusEffect(
    useCallback(() => {
      return () => {
        setFailureCode(null);
        setFailedProduct(null);
        setToast(null);
      };
    }, [])
  );

  const askToRemove = useCallback((product: Product) => {
    setFailureCode(null);
    setPendingProduct(product);
  }, []);

  const cancel = useCallback(() => setPendingProduct(null), []);

  const remove = useCallback(
    async (product: Product) => {
      const { id } = product;
      setFailureCode(null);
      setFailedProduct(null);
      try {
        await removeExpiredProduct(id);
        setToast((current) => ({
          message: expiredStrings.removed,
          id: (current?.id ?? 0) + 1,
        }));
      } catch (error) {
        const code = productErrorCode(error);
        if (code === 'not-found') {
          // Removed on another device: nothing to retry, the list catches up.
          setToast((current) => ({
            message: submitErrorStrings.notFound,
            id: (current?.id ?? 0) + 1,
          }));
          expired.refresh();
          return;
        }
        setFailureCode(code);
        setFailedProduct(product);
      }
    },
    [expired, removeExpiredProduct]
  );

  const confirm = useCallback(() => {
    if (!pendingProduct) return;
    const product = pendingProduct;
    setPendingProduct(null);
    return remove(product);
  }, [pendingProduct, remove]);

  const retry = useCallback(() => {
    if (failedProduct) return remove(failedProduct);
  }, [failedProduct, remove]);

  const dismissFailure = useCallback(() => {
    setFailureCode(null);
    setFailedProduct(null);
  }, []);

  const hideToast = useCallback(() => setToast(null), []);

  return {
    pendingProduct,
    failureCode,
    toast,
    askToRemove,
    cancel,
    confirm,
    retry,
    dismissFailure,
    hideToast,
  };
}
