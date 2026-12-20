import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
} from 'react';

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

// A confirmation the list shows once it is on screen again.
export interface ListNotice {
  message: string;
  // The product to bring into view and highlight, if the notice is about one.
  highlightProductId?: string;
}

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
  // True while the server still has pages to give for this filter.
  hasMorePages: boolean;
  isLoadingMore: boolean;
  hasLoadMoreFailed: boolean;
  loadMore: () => Promise<void>;
  // Pull to refresh: keeps showing the list while it loads again.
  refresh: () => Promise<void>;
  isRefreshing: boolean;
  hasRefreshFailed: boolean;
  addProduct: (draft: ProductDraft) => Promise<Product>;
  // Both reject when the repository does and leave the list as it was.
  updateQuantities: (updates: QuantityUpdate[]) => Promise<void>;
  removeProducts: (productIds: string[]) => Promise<void>;
  // Missing when favorites are not supported: screens offer no star then.
  toggleFavorite?: (productId: string) => void;
  // Leaves a confirmation for the list. It is not shown at once: the screen
  // that posts it is still on top, and the list takes it when it comes back.
  postNotice: (notice: ListNotice) => void;
  // Hands the pending confirmation over, once.
  takeNotice: () => ListNotice | null;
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
    hasMorePages,
    isLoadingMore,
    hasLoadMoreFailed,
    loadMore,
    refresh,
    isRefreshing,
    hasRefreshFailed,
  } = useProductList(repository);
  const { addProduct, updateQuantities, removeProducts, toggleFavorite } =
    useProductChanges(repository, { products, setProducts, refresh, reload });
  // A ref: posting must not render, and only the list reads it.
  const pendingNotice = useRef<ListNotice | null>(null);
  const postNotice = useCallback((notice: ListNotice) => {
    pendingNotice.current = notice;
  }, []);
  const takeNotice = useCallback(() => {
    const notice = pendingNotice.current;
    pendingNotice.current = null;
    return notice;
  }, []);

  const value = useMemo(
    () => ({
      status,
      errorCode,
      products,
      filter,
      changeFilter,
      reload,
      hasMorePages,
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
      postNotice,
      takeNotice,
    }),
    [
      status,
      errorCode,
      products,
      filter,
      changeFilter,
      reload,
      hasMorePages,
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
      postNotice,
      takeNotice,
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
