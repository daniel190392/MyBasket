import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import { AppState } from 'react-native';

import { useProductChanges } from './useProductChanges';
import { useProductList } from './useProductList';
import { useToday } from './useToday';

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

// The expired products: a list of its own, with no filter, in its own tab.
interface ExpiredListState {
  status: ProductsStatus;
  errorCode: ProductErrorCode;
  // The latest expired first.
  products: Product[];
  hasMorePages: boolean;
  isLoadingMore: boolean;
  hasLoadMoreFailed: boolean;
  // Why loading the next page failed; `null` when it did not.
  loadMoreErrorCode: ProductErrorCode | null;
  loadMore: () => Promise<void>;
  retryLoad: () => void;
  isReloading: boolean;
  refresh: () => Promise<void>;
  isRefreshing: boolean;
  // Why the last refresh failed; `null` when it did not.
  refreshErrorCode: ProductErrorCode | null;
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
  // The retry of a failed first load, and whether it is running.
  retryLoad: () => void;
  isReloading: boolean;
  // True while the server still has pages to give for this filter.
  hasMorePages: boolean;
  isLoadingMore: boolean;
  hasLoadMoreFailed: boolean;
  loadMoreErrorCode: ProductErrorCode | null;
  loadMore: () => Promise<void>;
  // Pull to refresh: keeps showing the list while it loads again.
  refresh: () => Promise<void>;
  isRefreshing: boolean;
  // Why the last refresh failed; `null` when it did not.
  refreshErrorCode: ProductErrorCode | null;
  addProduct: (draft: ProductDraft) => Promise<Product>;
  // Both reject when the repository does and leave the list as it was.
  updateQuantities: (updates: QuantityUpdate[]) => Promise<void>;
  removeProducts: (productIds: string[]) => Promise<void>;
  expired: ExpiredListState;
  // True once the list of expired products is loaded and holds any. It is the
  // dot on the tab: a failed load says nothing, so it shows no dot either.
  hasExpired: boolean;
  // Rejects when the repository does and leaves the list as it was.
  removeExpiredProduct: (productId: string) => Promise<void>;
  // Removes the given expired products in steps that report how many are
  // gone. Rejects when a step fails for good; the earlier ones stay removed.
  removeExpiredProducts: (
    productIds: string[],
    onProgress: (removed: number) => void
  ) => Promise<void>;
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
  const today = useToday();
  const {
    status,
    errorCode,
    products,
    setProducts,
    filter,
    changeFilter,
    reload,
    retryLoad,
    isReloading,
    hasMorePages,
    isLoadingMore,
    hasLoadMoreFailed,
    loadMoreErrorCode,
    loadMore,
    refresh,
    isRefreshing,
    refreshErrorCode,
  } = useProductList(repository, 'current', today);
  const expiredList = useProductList(repository, 'expired', today);
  const {
    addProduct,
    updateQuantities,
    removeProducts,
    removeExpiredProduct,
    removeExpiredProducts,
    toggleFavorite,
  } = useProductChanges(
    repository,
    { products, setProducts, refresh, reload },
    { setProducts: expiredList.setProducts, refresh: expiredList.refresh },
    today
  );

  // Coming back to the front may bring expired products (or remove some on
  // another device): the dot is checked again.
  const refreshExpired = expiredList.refresh;
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshExpired();
    });
    return () => subscription.remove();
  }, [refreshExpired]);

  const {
    status: expiredStatus,
    errorCode: expiredErrorCode,
    products: expiredProducts,
    hasMorePages: hasMoreExpiredPages,
    isLoadingMore: isLoadingMoreExpired,
    hasLoadMoreFailed: hasLoadMoreExpiredFailed,
    loadMoreErrorCode: loadMoreExpiredErrorCode,
    loadMore: loadMoreExpired,
    retryLoad: retryExpiredLoad,
    isReloading: isReloadingExpired,
    isRefreshing: isRefreshingExpired,
    refreshErrorCode: refreshExpiredErrorCode,
  } = expiredList;
  const expired = useMemo(
    () => ({
      status: expiredStatus,
      errorCode: expiredErrorCode,
      products: expiredProducts,
      hasMorePages: hasMoreExpiredPages,
      isLoadingMore: isLoadingMoreExpired,
      hasLoadMoreFailed: hasLoadMoreExpiredFailed,
      loadMoreErrorCode: loadMoreExpiredErrorCode,
      loadMore: loadMoreExpired,
      retryLoad: retryExpiredLoad,
      isReloading: isReloadingExpired,
      refresh: refreshExpired,
      isRefreshing: isRefreshingExpired,
      refreshErrorCode: refreshExpiredErrorCode,
    }),
    [
      expiredStatus,
      expiredErrorCode,
      expiredProducts,
      hasMoreExpiredPages,
      isLoadingMoreExpired,
      hasLoadMoreExpiredFailed,
      loadMoreExpiredErrorCode,
      loadMoreExpired,
      retryExpiredLoad,
      isReloadingExpired,
      refreshExpired,
      isRefreshingExpired,
      refreshExpiredErrorCode,
    ]
  );
  const hasExpired = expired.products.length > 0;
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
      retryLoad,
      isReloading,
      hasMorePages,
      isLoadingMore,
      hasLoadMoreFailed,
      loadMoreErrorCode,
      loadMore,
      refresh,
      isRefreshing,
      refreshErrorCode,
      addProduct,
      updateQuantities,
      removeProducts,
      expired,
      hasExpired,
      removeExpiredProduct,
      removeExpiredProducts,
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
      retryLoad,
      isReloading,
      hasMorePages,
      isLoadingMore,
      hasLoadMoreFailed,
      loadMoreErrorCode,
      loadMore,
      refresh,
      isRefreshing,
      refreshErrorCode,
      addProduct,
      updateQuantities,
      removeProducts,
      expired,
      hasExpired,
      removeExpiredProduct,
      removeExpiredProducts,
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
