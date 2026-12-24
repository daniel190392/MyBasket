import type { Product } from '../product/product';
import type { ProductRepository } from '../repository/ProductRepository';

// The items of one product, the closest expiration first. The backend has no
// filter by barcode, so every page of the pantry is read; an item whose name
// was typed differently would be missed by a search by name.
export async function listLots(
  repository: ProductRepository,
  barcode: string
): Promise<Product[]> {
  const lots: Product[] = [];
  let cursor: string | undefined;
  do {
    const page = await repository.list(cursor ? { cursor } : {});
    lots.push(
      ...page.products.filter(
        (product) => product.barcode === barcode && product.quantity.count > 0
      )
    );
    cursor = page.nextCursor ?? undefined;
  } while (cursor !== undefined);
  return lots.sort((a, b) => a.expirationDate.localeCompare(b.expirationDate));
}
