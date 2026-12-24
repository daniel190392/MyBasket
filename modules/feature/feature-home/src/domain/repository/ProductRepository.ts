import type { Favorite, FavoriteDetail } from '../product/favorite';
import type {
  Product,
  ProductCategory,
  ProductDraft,
} from '../product/product';

export interface QuantityUpdate {
  productId: string;
  // The new number of packages.
  count: number;
}

// Which side of today a list shows. A product that expires today is current.
export interface ListScope {
  kind: 'expired' | 'current';
  // The day on the device, as `YYYY-MM-DD`: the backend does not know the
  // user's time zone.
  today: string;
}

export interface ProductListRequest {
  // Opaque: the one a page returned, sent back untouched for the next page.
  cursor?: string;
  query?: string;
  category?: ProductCategory;
  // Without it the list is the whole inventory.
  scope?: ListScope;
}

export interface ProductPage {
  products: Product[];
  // `null` is the only sign that there are no more pages: a page can hold
  // fewer products than the page size and still have a next one.
  nextCursor: string | null;
}

export interface FavoritesRepository {
  // Every favorite (at most 50), already in the order to show them. `today` is
  // the day on the device, as `YYYY-MM-DD`.
  list(today: string): Promise<Favorite[]>;
  // Also refreshes the detail of one already kept. Rejects with `conflict` for
  // a new one over the limit.
  add(favorite: FavoriteDetail): Promise<void>;
  // Removing one that is not kept is not an error.
  remove(barcode: string): Promise<void>;
}

export interface ProductRepository {
  // Products come sorted by expiration date, the closest first, across pages;
  // the expired scope goes the other way: the latest expired first.
  // Changing the query or the category means starting again without a cursor.
  list(request?: ProductListRequest): Promise<ProductPage>;
  create(draft: ProductDraft): Promise<Product>;
  // All-or-nothing: either every update is saved or none is.
  updateQuantities(updates: QuantityUpdate[]): Promise<void>;
  // All-or-nothing: either every product is removed or none is.
  remove(productIds: string[]): Promise<void>;
  // Implement it only if favorites can be stored: without it the feature hides
  // them (no star and no tab).
  favorites?: FavoritesRepository;
}
