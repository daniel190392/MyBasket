import React, { createContext, useContext, useMemo } from 'react';

import { useProductChanges } from './useProductChanges';
import { useProductList } from './useProductList';

import type { ProductFilter } from '../domain/actions/productList';
import type { Product, ProductDraft } from '../domain/product/product';
import type {
  ProductRepository,
  QuantityUpdate,
} from '../domain/repository/ProductRepository';
import type { ProductErrorCode } from '../domain/repository/ProductRepositoryError';
import type { ProductsStatus } from './useProductList';

import type { ReactNode } from 'react';

interface ProductsContextValue {
  status: ProductsStatus;
  // Why the first load failed; only meaningful while the status is 'error'.
  errorCode: ProductErrorCode;
  // The products loaded so far, for the current filter.
  products: Product[];
  filter: ProductFilter;
  // Starts the list again from its first page.
  changeFilter: (change: Partial<ProductFilter>) => void;
  reload: () => void;
  isLoadingMore: boolean;
  hasLoadMoreFailed: boolean;
  loadMore: () => Promise<void>;
  // Pull to refresh: keeps showing the list while it loads again.
  refresh: () => Promise<void>;
  isRefreshing: boolean;
  hasRefreshFailed: boolean;
  addProduct: (draft: ProductDraft) => Promise<void>;
  // Both reject when the repository does and leave the list as it was.
  updateQuantities: (updates: QuantityUpdate[]) => Promise<void>;
  removeProducts: (productIds: string[]) => Promise<void>;
  // Missing when favorites are not supported: screens offer no star then.
  toggleFavorite?: (productId: string) => void;
}

const ProductsContext = createContext<ProductsContextValue | null>(null);

interface ProductsProviderProps {
  repository: ProductRepository;
  children: ReactNode;
}

export function ProductsProvider({
  repository,
  children,
}: ProductsProviderProps) {
  const {
    status,
    errorCode,
    products,
    setProducts,
    filter,
    changeFilter,
    reload,
    isLoadingMore,
    hasLoadMoreFailed,
    loadMore,
    refresh,
    isRefreshing,
    hasRefreshFailed,
  } = useProductList(repository);
  const { addProduct, updateQuantities, removeProducts, toggleFavorite } =
    useProductChanges(repository, { products, setProducts, refresh, reload });

  const value = useMemo(
    () => ({
      status,
      errorCode,
      products,
      filter,
      changeFilter,
      reload,
      isLoadingMore,
      hasLoadMoreFailed,
      loadMore,
      refresh,
      isRefreshing,
      hasRefreshFailed,
      addProduct,
      updateQuantities,
      removeProducts,
      toggleFavorite,
    }),
    [
      status,
      errorCode,
      products,
      filter,
      changeFilter,
      reload,
      isLoadingMore,
      hasLoadMoreFailed,
      loadMore,
      refresh,
      isRefreshing,
      hasRefreshFailed,
      addProduct,
      updateQuantities,
      removeProducts,
      toggleFavorite,
    ]
  );

  return (
    <ProductsContext.Provider value={value}>
      {children}
    </ProductsContext.Provider>
  );
}

export function useProducts(): ProductsContextValue {
  const context = useContext(ProductsContext);
  if (!context) {
    throw new Error('useProducts must be used inside a ProductsProvider');
  }
  return context;
}
