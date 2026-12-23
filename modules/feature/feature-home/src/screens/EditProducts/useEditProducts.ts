import { useEffect, useState } from 'react';

import {
  NO_CHANGES,
  countChanges,
  onlyExistingProducts,
  setCount,
  toRequests,
  toggleRemoval,
  withoutCounts,
} from '../../domain/actions/editChanges';
import { productErrorCode } from '../../domain/repository/ProductRepositoryError';
import { useProducts } from '../../state/ProductsProvider';
import { editProductsStrings, submitErrorStrings } from '../strings';

import type { Product } from '../../domain/product/product';
import type { ProductErrorCode } from '../../domain/repository/ProductRepositoryError';

type Toast = { message: string; id: number };

export function useEditProducts() {
  const { products, updateQuantities, removeProducts, refresh, postNotice } =
    useProducts();
  const [changes, setChanges] = useState(NO_CHANGES);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [saveErrorCode, setSaveErrorCode] = useState<ProductErrorCode | null>(
    null
  );
  const [toast, setToast] = useState<Toast | null>(null);

  // A product removed on another device leaves the list when it refreshes,
  // and its edits with it: they could never be saved.
  useEffect(() => {
    const ids = new Set(products.map(({ id }) => id));
    setChanges((current) => onlyExistingProducts(current, ids));
  }, [products]);

  const changeCount = countChanges(changes);

  const changeProductCount = (product: Product, count: number) =>
    setChanges((current) => setCount(current, product, count));

  const toggleProductRemoval = (productId: string) =>
    setChanges((current) => toggleRemoval(current, productId));

  // The backend takes the counts and the removals in two calls, each of them
  // all-or-nothing. What the first call saved stops being pending, so after a
  // failure in the second one a retry only sends what is left.
  const save = async () => {
    setSaveErrorCode(null);
    setIsSaving(true);
    try {
      const { updates, removedIds } = toRequests(changes);
      if (updates.length > 0) {
        await updateQuantities(updates);
        setChanges((current) => withoutCounts(current, updates));
      }
      if (removedIds.length > 0) {
        await removeProducts(removedIds);
      }
      setChanges(NO_CHANGES);
      // Only after both calls succeeded: a failure keeps the edit mode open.
      postNotice({ message: editProductsStrings.saved });
      setIsSaved(true);
    } catch (error) {
      const code = productErrorCode(error);
      if (code === 'not-found') {
        setToast((current) => ({
          message: submitErrorStrings.notFound,
          id: (current?.id ?? 0) + 1,
        }));
        refresh();
      } else {
        setSaveErrorCode(code);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const dismissSaveError = () => setSaveErrorCode(null);
  const hideToast = () => setToast(null);

  return {
    changes,
    changeCount,
    isSaving,
    isSaved,
    saveErrorCode,
    dismissSaveError,
    toast,
    hideToast,
    changeProductCount,
    toggleProductRemoval,
    save,
  };
}
