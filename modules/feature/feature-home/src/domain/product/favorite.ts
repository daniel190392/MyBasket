import type { PackageContent, Packaging, ProductCategory } from './product';

// A favorite is a product the user keeps by its barcode, whether or not there
// is stock of it. The detail is a copy taken when it was marked.
// The most a user can keep; the backend refuses one more.
export const MAX_FAVORITES = 50;

export interface FavoriteDetail {
  // 14-digit GTIN.
  barcode: string;
  name: string;
  category?: ProductCategory;
  packaging?: Packaging;
  content?: PackageContent;
}

// A favorite as the list returns it, with what the pantry holds of it.
export interface Favorite extends FavoriteDetail {
  // Packages of the items that are not expired.
  totalStock: number;
  // `YYYY-MM-DD` of the nearest of those items; none without stock.
  nearestExpiration?: string;
  // It has items left and all of them are expired.
  isExpired: boolean;
}
