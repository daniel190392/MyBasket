import type { Product, ProductDraft } from '../domain/product/product';
import { withUpdatedCounts, withoutProducts } from '../domain/actions/editChanges';
import { filterProducts } from '../domain/actions/productList';

import type {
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
      name: 'Yogur natural',
      category: 'dairy',
      quantity: { count: 4, packaging: 'pack' },
      expirationDate: daysFrom(today, 1),
      isFavorite: true,
    },
    {
      id: 'sample-chicken',
      name: 'Pollo fresco',
      category: 'food',
      quantity: { count: 1, content: { size: 1, unit: 'kg' } },
      expirationDate: daysFrom(today, 3),
      isFavorite: false,
    },
    {
      id: 'sample-milk',
      name: 'Leche entera',
      category: 'drinks',
      quantity: {
        count: 2,
        packaging: 'bottle',
        content: { size: 1, unit: 'l' },
      },
      expirationDate: daysFrom(today, 12),
      isFavorite: true,
    },
    {
      id: 'sample-pasta',
      name: 'Pasta integral',
      category: 'food',
      quantity: {
        count: 1,
        packaging: 'bag',
        content: { size: 500, unit: 'g' },
      },
      expirationDate: daysFrom(today, 300),
      isFavorite: true,
    },
  ];
}

interface InMemoryProductRepositoryOptions {
  products?: Product[];
  delayMs?: number;
  pageSize?: number;
}

export class InMemoryProductRepository implements ProductRepository {
  private products: Product[];
  private readonly delayMs: number;
  private readonly pageSize: number;
  private createdCount = 0;

  constructor({
    products = createSampleProducts(new Date()),
    delayMs = SAMPLE_DELAY_MS,
    pageSize = DEFAULT_PAGE_SIZE,
  }: InMemoryProductRepositoryOptions = {}) {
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
  }: ProductListRequest = {}): Promise<ProductPage> {
    await this.simulateLatency();
    const matching = filterProducts(this.products, {
      query,
      category: category ?? null,
    }).sort((first, second) =>
      first.expirationDate.localeCompare(second.expirationDate)
    );
    const start = cursor === undefined ? 0 : Number(cursor);
    const end = start + this.pageSize;
    return {
      products: matching.slice(start, end),
      nextCursor: end < matching.length ? String(end) : null,
    };
  }

  async create(draft: ProductDraft): Promise<Product> {
    await this.simulateLatency();
    this.createdCount += 1;
    const product: Product = {
      ...draft,
      id: `created-${this.createdCount}`,
      isFavorite: false,
    };
    this.products = [...this.products, product];
    return product;
  }

  async updateQuantities(updates: QuantityUpdate[]): Promise<void> {
    await this.simulateLatency();
    this.products = withUpdatedCounts(this.products, updates);
  }

  async remove(productIds: string[]): Promise<void> {
    await this.simulateLatency();
    this.products = withoutProducts(this.products, productIds);
  }

  async setFavorite(productId: string, isFavorite: boolean): Promise<void> {
    await this.simulateLatency();
    this.products = this.products.map((product) =>
      product.id === productId ? { ...product, isFavorite } : product
    );
  }

  private simulateLatency(): Promise<void> {
    if (this.delayMs === 0) return Promise.resolve();
    return new Promise((resolve) => setTimeout(resolve, this.delayMs));
  }
}
