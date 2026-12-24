import { MAX_FAVORITES } from '../domain/product/favorite';

import type { Favorite, FavoriteDetail } from '../domain/product/favorite';
import type { Product, ProductDraft } from '../domain/product/product';
import {
  withUpdatedCounts,
  withoutProducts,
} from '../domain/actions/editChanges';
import { filterProducts } from '../domain/actions/productList';

import type {
  FavoritesRepository,
  ProductListRequest,
  ProductPage,
  ProductRepository,
  QuantityUpdate,
} from '../domain/repository/ProductRepository';

const SAMPLE_DELAY_MS = 300;
const DEFAULT_PAGE_SIZE = 20;

function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function daysFrom(today: Date, days: number): string {
  return toIsoDate(
    new Date(today.getFullYear(), today.getMonth(), today.getDate() + days)
  );
}

// Dates are relative to `today` so the sample keeps showing every expiration
// level no matter when the example runs.
export function createSampleProducts(today: Date): Product[] {
  return [
    {
      id: 'sample-yogurt',
      barcode: '08410000000013',
      name: 'Yogur natural',
      category: 'dairy',
      quantity: { count: 4, packaging: 'pack' },
      expirationDate: daysFrom(today, 1),
    },
    {
      id: 'sample-chicken',
      name: 'Pollo fresco',
      category: 'food',
      quantity: { count: 1, content: { size: 1, unit: 'kg' } },
      expirationDate: daysFrom(today, 3),
    },
    {
      id: 'sample-milk',
      barcode: '08410000000020',
      name: 'Leche entera',
      category: 'drinks',
      quantity: {
        count: 2,
        packaging: 'bottle',
        content: { size: 1, unit: 'l' },
      },
      expirationDate: daysFrom(today, 12),
    },
    {
      id: 'sample-pasta',
      barcode: '08410000000037',
      name: 'Pasta integral',
      category: 'food',
      quantity: {
        count: 1,
        packaging: 'bag',
        content: { size: 500, unit: 'g' },
      },
      expirationDate: daysFrom(today, 300),
    },
  ];
}

// The yogurt, the milk and the pasta of the sample.
export const SAMPLE_FAVORITES: FavoriteDetail[] = [
  { barcode: '08410000000013', name: 'Yogur natural', category: 'dairy' },
  { barcode: '08410000000020', name: 'Leche entera', category: 'drinks' },
  { barcode: '08410000000037', name: 'Pasta integral', category: 'food' },
];

type RepositoryMethod =
  | 'list'
  | 'create'
  | 'updateQuantities'
  | 'remove'
  | 'listFavorites'
  | 'addFavorite'
  | 'removeFavorite';

// A call kept waiting by `holdNext`, until the test settles it.
export interface HeldCall {
  resolve: () => void;
  reject: (error: Error) => void;
}

interface InMemoryProductRepositoryOptions {
  products?: Product[];
  delayMs?: number;
  pageSize?: number;
  favorites?: FavoriteDetail[];
}

export class InMemoryProductRepository implements ProductRepository {
  private products: Product[];
  private readonly delayMs: number;
  private readonly pageSize: number;
  private createdCount = 0;
  private readonly kept: Map<string, FavoriteDetail>;
  private readonly failures = new Map<RepositoryMethod, Error[]>();
  private readonly holds = new Map<RepositoryMethod, Promise<void>[]>();

  constructor({
    products = createSampleProducts(new Date()),
    delayMs = SAMPLE_DELAY_MS,
    pageSize = DEFAULT_PAGE_SIZE,
    favorites = SAMPLE_FAVORITES,
  }: InMemoryProductRepositoryOptions = {}) {
    this.kept = new Map(
      favorites.map((favorite) => [favorite.barcode, favorite])
    );
    this.products = products;
    this.delayMs = delayMs;
    this.pageSize = pageSize;
  }

  // The cursor is the offset into the filtered, sorted list; the real backend
  // keeps its own opaque one.
  async list({
    cursor,
    query = '',
    category,
    scope,
  }: ProductListRequest = {}): Promise<ProductPage> {
    await this.enter('list');
    const direction = scope?.kind === 'expired' ? -1 : 1;
    const matching = filterProducts(this.products, {
      query,
      category: category ?? null,
    })
      .filter(
        ({ expirationDate }) =>
          scope === undefined ||
          (scope.kind === 'expired'
            ? expirationDate < scope.today
            : expirationDate >= scope.today)
      )
      .sort(
        (first, second) =>
          direction * first.expirationDate.localeCompare(second.expirationDate)
      );
    const start = cursor === undefined ? 0 : Number(cursor);
    const end = start + this.pageSize;
    return {
      products: matching.slice(start, end),
      nextCursor: end < matching.length ? String(end) : null,
    };
  }

  async create(draft: ProductDraft): Promise<Product> {
    await this.enter('create');
    this.createdCount += 1;
    const product: Product = {
      ...draft,
      id: `created-${this.createdCount}`,
    };
    this.products = [...this.products, product];
    return product;
  }

  async updateQuantities(updates: QuantityUpdate[]): Promise<void> {
    await this.enter('updateQuantities');
    this.products = withUpdatedCounts(this.products, updates);
  }

  async remove(productIds: string[]): Promise<void> {
    await this.enter('remove');
    this.products = withoutProducts(this.products, productIds);
  }

  readonly favorites: FavoritesRepository = {
    list: async (today) => {
      await this.enter('listFavorites');
      return [...this.kept.values()].map((favorite) =>
        this.withStock(favorite, today)
      );
    },
    add: async (favorite) => {
      await this.enter('addFavorite');
      this.keep(favorite);
    },
    remove: async (barcode) => {
      await this.enter('removeFavorite');
      this.kept.delete(barcode);
    },
  };

  private keep(favorite: FavoriteDetail): void {
    if (!this.kept.has(favorite.barcode) && this.kept.size >= MAX_FAVORITES) {
      throw Object.assign(new Error('conflict'), { code: 'conflict' });
    }
    this.kept.set(favorite.barcode, favorite);
  }

  private withStock(favorite: FavoriteDetail, today: string): Favorite {
    const items = this.products.filter(
      (product) =>
        product.barcode === favorite.barcode && product.quantity.count > 0
    );
    const current = items
      .filter(({ expirationDate }) => expirationDate >= today)
      .sort((first, second) =>
        first.expirationDate.localeCompare(second.expirationDate)
      );
    return {
      ...favorite,
      totalStock: current.reduce((sum, item) => sum + item.quantity.count, 0),
      nearestExpiration: current[0]?.expirationDate,
      isExpired: items.length > 0 && current.length === 0,
    };
  }

  // The next call to `method` rejects with `error`, before it changes
  // anything. Call it again to fail the calls after that one too.
  failNext(method: RepositoryMethod, error: Error): void {
    this.failures.set(method, [...(this.failures.get(method) ?? []), error]);
  }

  // The next call to `method` waits until the test settles it, so a test can
  // make an answer arrive late or out of order.
  holdNext(method: RepositoryMethod): HeldCall {
    let control!: HeldCall;
    const waiting = new Promise<void>((resolve, reject) => {
      control = { resolve, reject };
    });
    this.holds.set(method, [...(this.holds.get(method) ?? []), waiting]);
    return control;
  }

  // Latency first, then a hold or a failure set for this call.
  private async enter(method: RepositoryMethod): Promise<void> {
    await this.simulateLatency();
    await this.holds.get(method)?.shift();
    const error = this.failures.get(method)?.shift();
    if (error) throw error;
  }

  private simulateLatency(): Promise<void> {
    if (this.delayMs === 0) return Promise.resolve();
    return new Promise((resolve) => setTimeout(resolve, this.delayMs));
  }
}
