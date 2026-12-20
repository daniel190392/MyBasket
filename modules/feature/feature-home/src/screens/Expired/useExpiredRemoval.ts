import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { productErrorCode } from '../../domain/repository/ProductRepositoryError';
import { useProducts } from '../../state/ProductsProvider';
import { expiredStrings } from '../strings';

import type { Product } from '../../domain/product/product';
import type { ProductErrorCode } from '../../domain/repository/ProductRepositoryError';

type Toast = { message: string; id: number };

// Removing an expired product: ask first, then remove, then say how it went.
export function useExpiredRemoval() {
  const { removeExpiredProduct } = useProducts();
  const [pendingProduct, setPendingProduct] = useState<Product | null>(null);
  const [failureCode, setFailureCode] = useState<ProductErrorCode | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);

  // The failure is about what the user just tried: it does not outlive the tab.
  useFocusEffect(
    useCallback(() => {
      return () => {
        setFailureCode(null);
        setToast(null);
      };
    }, [])
  );

  const askToRemove = useCallback((product: Product) => {
    setFailureCode(null);
    setPendingProduct(product);
  }, []);

  const cancel = useCallback(() => setPendingProduct(null), []);

  const confirm = useCallback(async () => {
    if (!pendingProduct) return;
    const { id } = pendingProduct;
    setPendingProduct(null);
    try {
      await removeExpiredProduct(id);
      setToast((current) => ({
        message: expiredStrings.removed,
        id: (current?.id ?? 0) + 1,
      }));
    } catch (error) {
      setFailureCode(productErrorCode(error));
    }
  }, [pendingProduct, removeExpiredProduct]);

  const hideToast = useCallback(() => setToast(null), []);

  return {
    pendingProduct,
    failureCode,
    toast,
    askToRemove,
    cancel,
    confirm,
    hideToast,
  };
}
