import { isApiError } from 'api-client';

import {
  toBackendDraft,
  toBackendFavorite,
  toFavorite,
  toProduct,
} from './productMapping';

import type { ApiClient, ApiErrorCode } from 'api-client';
import type {
  ProductErrorCode,
  ProductListRequest,
  ProductRepository,
  ProductRepositoryError,
} from 'feature-home';
import type { BackendFavorite, BackendProduct } from './productMapping';

const PRODUCTS_PATH = '/products';
const BATCH_DELETE_PATH = '/products/batch-delete';
// The most entries the backend takes in one bulk call.
const BULK_LIMIT = 25;
const FAVORITES_PATH = '/favorites';

const favoritePath = (barcode: string) =>
  `${FAVORITES_PATH}/${encodeURIComponent(barcode)}`;

type FavoritesResponse = {
  favorites: BackendFavorite[];
};

type ProductsResponse = {
  products: BackendProduct[];
  nextCursor: string | null;
};

// The home explains three causes and tells two more apart (the product is
// gone, or the request clashes with the current state); any other failure,
// including a rejected body (400), is just "unknown".
const ERROR_CODES: Partial<Record<ApiErrorCode, ProductErrorCode>> = {
  network: 'offline',
  unauthorized: 'unauthorized',
  server: 'server',
  'not-found': 'not-found',
  conflict: 'conflict',
};

// The values are sent as they come: the backend normalizes the query and
// takes the category and the cursor as they are. URLSearchParams is avoided
// because React Native does not implement all of it.
function listPath({
  cursor,
  query,
  category,
  scope,
}: ProductListRequest): string {
  // The backend takes the scope and the day together or not at all.
  const parameters = Object.entries({
    cursor,
    q: query,
    category,
    scope: scope?.kind,
    today: scope?.today,
  })
    .filter(([, value]) => value !== undefined)
    .map(([name, value]) => `${name}=${encodeURIComponent(String(value))}`);
  return parameters.length === 0
    ? PRODUCTS_PATH
    : `${PRODUCTS_PATH}?${parameters.join('&')}`;
}

function inGroups<Item>(items: Item[], size: number): Item[][] {
  const groups: Item[][] = [];
  for (let start = 0; start < items.length; start += size) {
    groups.push(items.slice(start, start + size));
  }
  return groups;
}

// A bulk call that names products the server does not have answers
// `404 Products not found: <id>, <id>` (api-contract 3.6).
// The ids are UUIDs, so splitting the list on commas is safe.
const MISSING_IDS_PREFIX = 'Products not found: ';

function missingIdsOf(error: unknown): string[] | undefined {
  if (!isApiError(error) || error.code !== 'not-found') return undefined;
  const { detail } = error;
  if (!detail?.startsWith(MISSING_IDS_PREFIX)) return undefined;
  return detail
    .slice(MISSING_IDS_PREFIX.length)
    .split(',')
    .map((id) => id.trim())
    .filter((id) => id !== '');
}

function toRepositoryError(error: unknown): ProductRepositoryError {
  const code = (isApiError(error) && ERROR_CODES[error.code]) || 'unknown';
  const missingIds = missingIdsOf(error);
  return Object.assign(new Error(code), {
    code,
    ...(missingIds && { missingIds }),
  });
}

async function translatingErrors<Result>(
  call: () => Promise<Result>
): Promise<Result> {
  try {
    return await call();
  } catch (error) {
    throw toRepositoryError(error);
  }
}

export function createApiProductRepository(
  apiClient: ApiClient
): ProductRepository {
  return {
    list: (request = {}) =>
      translatingErrors(async () => {
        const { products, nextCursor } =
          await apiClient.request<ProductsResponse>(listPath(request));
        return { products: products.map(toProduct), nextCursor };
      }),
    create: (draft) =>
      translatingErrors(async () => {
        const backendProduct = await apiClient.request<BackendProduct>(
          PRODUCTS_PATH,
          { method: 'POST', body: toBackendDraft(draft) }
        );
        return toProduct(backendProduct);
      }),
    // Each bulk call is all-or-nothing; only more than 25 entries need several.
    updateQuantities: (updates) =>
      translatingErrors(async () => {
        for (const group of inGroups(updates, BULK_LIMIT)) {
          await apiClient.request(PRODUCTS_PATH, {
            method: 'PATCH',
            body: {
              products: group.map(({ productId, count }) => ({
                productId,
                quantity: count,
              })),
            },
          });
        }
      }),
    remove: (productIds) =>
      translatingErrors(async () => {
        for (const group of inGroups(productIds, BULK_LIMIT)) {
          await apiClient.request(BATCH_DELETE_PATH, {
            method: 'POST',
            body: { productIds: group },
          });
        }
      }),
    favorites: {
      list: (today) =>
        translatingErrors(async () => {
          const { favorites } = await apiClient.request<FavoritesResponse>(
            `${FAVORITES_PATH}?today=${encodeURIComponent(today)}`
          );
          return favorites.map(toFavorite);
        }),
      add: (favorite) =>
        translatingErrors(async () => {
          await apiClient.request(favoritePath(favorite.barcode), {
            method: 'PUT',
            body: toBackendFavorite(favorite),
          });
        }),
      remove: (barcode) =>
        translatingErrors(async () => {
          await apiClient.request(favoritePath(barcode), { method: 'DELETE' });
        }),
    },
  };
}
