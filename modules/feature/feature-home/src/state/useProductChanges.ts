import { useCallback } from 'react';

import {
  withUpdatedCounts,
  withoutProducts,
} from '../domain/actions/editChanges';

import type { Product, ProductDraft } from '../domain/product/product';
import type {
  ProductRepository,
  QuantityUpdate,
} from '../domain/repository/ProductRepository';

import type { Dispatch, SetStateAction } from 'react';

type LoadedList = {
  setProducts: Dispatch<SetStateAction<Product[]>>;
  refresh: () => Promise<void>;
};

// What is written to the repository, and how the loaded list follows.
export function useProductChanges(
  repository: ProductRepository,
  { setProducts, refresh }: LoadedList
) {
  // Rejects when the repository does, so the form can tell the user. The list
  // starts again because the new product can belong in a page not loaded yet.
  const addProduct = useCallback(
    async (draft: ProductDraft) => {
      await repository.create(draft);
      refresh();
    },
    [repository, refresh]
  );

  const updateQuantities = useCallback(
    async (updates: QuantityUpdate[]) => {
      await repository.updateQuantities(updates);
      setProducts((current) => withUpdatedCounts(current, updates));
    },
    [repository, setProducts]
  );

  const removeProducts = useCallback(
    async (productIds: string[]) => {
      await repository.remove(productIds);
      setProducts((current) => withoutProducts(current, productIds));
    },
    [repository, setProducts]
  );

  return { addProduct, updateQuantities, removeProducts };
}
