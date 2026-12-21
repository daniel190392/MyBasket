import { useCallback } from 'react';

import {
  withUpdatedCounts,
  withoutProducts,
} from '../domain/actions/editChanges';
import { removeInChunks } from '../domain/actions/removeInChunks';

import type { Product, ProductDraft } from '../domain/product/product';
import type {
  ProductRepository,
  QuantityUpdate,
} from '../domain/repository/ProductRepository';

import type { Dispatch, SetStateAction } from 'react';

// The list of expired products, which a change in the pantry can touch.
type ExpiredList = {
  setProducts: Dispatch<SetStateAction<Product[]>>;
  refresh: () => Promise<void>;
};

type LoadedList = {
  products: Product[];
  setProducts: Dispatch<SetStateAction<Product[]>>;
  refresh: () => Promise<void>;
  reload: () => void;
};

// What is written to the repository, and how the loaded list follows.
export function useProductChanges(
  repository: ProductRepository,
  { products, setProducts, refresh, reload }: LoadedList,
  expired: ExpiredList,
  today: string
) {
  // Rejects when the repository does, so the form can tell the user. The list
  // starts again because the new product can belong in a page not loaded yet.
  const addProduct = useCallback(
    async (draft: ProductDraft) => {
      const product = await repository.create(draft);
      // Awaited so the list already has the product when the form closes; it
      // never rejects (a failed refresh only sets a flag).
      // A product already expired belongs to the other list, and so does the
      // dot on its tab.
      const isExpired = product.expirationDate < today;
      await Promise.all([refresh(), isExpired ? expired.refresh() : undefined]);
      return product;
    },
    [repository, refresh, expired, today]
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

  // Expired products can only be removed, one at a time. Rejects when the
  // repository does and leaves the list as it was.
  const removeExpiredProduct = useCallback(
    async (productId: string) => {
      await repository.remove([productId]);
      expired.setProducts((current) => withoutProducts(current, [productId]));
      // Read again, without waiting: it drops an older answer still in flight
      // that would bring the product back, and tells whether more expired
      // products remain in pages not loaded (the dot depends on it).
      void expired.refresh();
    },
    [repository, expired]
  );

  // Removes the given expired products in steps (see `removeInChunks`) and
  // drops from the list each step that went through. It rejects when a step
  // fails for good. The list is read again either way: it shows what remains,
  // and the dot depends on it.
  const removeExpiredProducts = useCallback(
    async (productIds: string[], onProgress: (removed: number) => void) => {
      let removedBefore = 0;
      try {
        await removeInChunks(repository, productIds, {
          onProgress: (removed) => {
            const stepIds = productIds.slice(removedBefore, removed);
            removedBefore = removed;
            expired.setProducts((current) => withoutProducts(current, stepIds));
            onProgress(removed);
          },
        });
      } finally {
        void expired.refresh();
      }
    },
    [repository, expired]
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
    removeExpiredProduct,
    removeExpiredProducts,
    // Missing when the repository cannot store favorites.
    toggleFavorite: repository.setFavorite ? toggleFavorite : undefined,
  };
}
