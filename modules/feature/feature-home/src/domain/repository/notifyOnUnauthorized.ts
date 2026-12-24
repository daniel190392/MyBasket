import { productErrorCode } from './ProductRepositoryError';

import type { ProductRepository } from './ProductRepository';

// A rejected call whose cause is an invalid session tells the owner once per
// call, then rejects as before: the screens still see the same error.
async function watching<Result>(
  call: () => Promise<Result>,
  onUnauthorized: () => void
): Promise<Result> {
  try {
    return await call();
  } catch (error) {
    if (productErrorCode(error) === 'unauthorized') onUnauthorized();
    throw error;
  }
}

// One place sees every failed call, so no screen has to remember to look for
// the expired session.
export function notifyOnUnauthorized(
  repository: ProductRepository,
  onUnauthorized: () => void
): ProductRepository {
  const { favorites } = repository;
  return {
    list: (request) => watching(() => repository.list(request), onUnauthorized),
    create: (draft) => watching(() => repository.create(draft), onUnauthorized),
    updateQuantities: (updates) =>
      watching(() => repository.updateQuantities(updates), onUnauthorized),
    remove: (productIds) =>
      watching(() => repository.remove(productIds), onUnauthorized),
    // Left out when the repository has none: its absence hides favorites.
    ...(favorites && {
      favorites: {
        list: (today) => watching(() => favorites.list(today), onUnauthorized),
        add: (favorite) =>
          watching(() => favorites.add(favorite), onUnauthorized),
        remove: (barcode) =>
          watching(() => favorites.remove(barcode), onUnauthorized),
      },
    }),
  };
}
