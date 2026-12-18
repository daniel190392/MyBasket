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
  products: Product[];
  setProducts: Dispatch<SetStateAction<Product[]>>;
  refresh: () => Promise<void>;
  reload: () => void;
};

// What is written to the repository, and how the loaded list follows.
export function useProductChanges(
  repository: ProductRepository,
  { products, setProducts, refresh, reload }: LoadedList
) {
  // Rejects when the repository does, so the form can tell the user. The list
  // starts again because the new product can belong in a page not loaded yet.
  const addProduct = useCallback(
    async (draft: ProductDraft) => {
      const product = await repository.create(draft);
      // Awaited so the list already has the product when the form closes; it
      // never rejects (a failed refresh only sets a flag).
      await refresh();
      return product;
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

  // The star answers right away; if the repository rejects the change the
  // list is loaded again, so the screen never shows a state that was not saved.
  const toggleFavorite = useCallback(
    (productId: string) => {
      const product = products.find((candidate) => candidate.id === productId);
      if (!product) return;

      const isFavorite = !product.isFavorite;
      setProducts((current) =>
        current.map((candidate) =>
          candidate.id === productId ? { ...candidate, isFavorite } : candidate
        )
      );
      repository.setFavorite?.(productId, isFavorite).catch(reload);
    },
    [products, repository, reload, setProducts]
  );

  return {
    addProduct,
    updateQuantities,
    removeProducts,
    // Missing when the repository cannot store favorites.
    toggleFavorite: repository.setFavorite ? toggleFavorite : undefined,
  };
}
