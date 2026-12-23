import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  NO_FILTER,
  appendPage,
  toListRequest,
} from '../domain/actions/productList';
import { productErrorCode } from '../domain/repository/ProductRepositoryError';

import type { ProductFilter } from '../domain/actions/productList';
import type { Product } from '../domain/product/product';
import type {
  ListScope,
  ProductRepository,
} from '../domain/repository/ProductRepository';
import type { ProductErrorCode } from '../domain/repository/ProductRepositoryError';

export type ProductsStatus = 'loading' | 'ready' | 'error';

// What is read from the repository: first load, filter, refresh and pages.
// `today` is an input: when the day changes the list starts again, because
// the products that crossed midnight belong to the other scope now.
export function useProductList(
  repository: ProductRepository,
  scopeKind: ListScope['kind'],
  today: string
) {
  const scope = useMemo(() => ({ kind: scopeKind, today }), [scopeKind, today]);
  const [status, setStatus] = useState<ProductsStatus>('loading');
  const [errorCode, setErrorCode] = useState<ProductErrorCode>('unknown');
  const [isRefreshing, setIsRefreshing] = useState(false);
  // Why the last refresh failed, kept while the retry runs so the banner does
  // not blink; `null` once a refresh or a new load succeeds.
  const [refreshErrorCode, setRefreshErrorCode] =
    useState<ProductErrorCode | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [filter, setFilter] = useState<ProductFilter>(NO_FILTER);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  // Why loading the next page failed; `null` when it did not.
  const [loadMoreErrorCode, setLoadMoreErrorCode] =
    useState<ProductErrorCode | null>(null);
  const [reloadCount, setReloadCount] = useState(0);
  // A retry of a failed load: the screen keeps the banner (busy) meanwhile.
  const [isReloading, setIsReloading] = useState(false);
  // Counts the times the list starts again, so an answer to a request made
  // for an older list (another filter, a refresh) is thrown away.
  const listVersion = useRef(0);

  useEffect(() => {
    let isCancelled = false;
    listVersion.current += 1;
    setStatus('loading');
    setRefreshErrorCode(null);
    setIsLoadingMore(false);
    setLoadMoreErrorCode(null);

    repository
      .list(toListRequest(filter, undefined, scope))
      .then((page) => {
        if (isCancelled) return;
        setProducts(page.products);
        setNextCursor(page.nextCursor);
        setStatus('ready');
        setIsReloading(false);
      })
      .catch((error: unknown) => {
        if (isCancelled) return;
        setErrorCode(productErrorCode(error));
        setStatus('error');
        setIsReloading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [repository, filter, reloadCount, scope]);

  const changeFilter = useCallback((change: Partial<ProductFilter>) => {
    setFilter((current) => {
      const next = { ...current, ...change };
      const isSame =
        next.query === current.query && next.category === current.category;
      // Returning the same object keeps the list as it is.
      return isSame ? current : next;
    });
  }, []);

  const reload = useCallback(() => {
    setReloadCount((count) => count + 1);
  }, []);

  // The retry offered by the error banner, which stays on screen (busy) while
  // the list loads again. `reload` alone shows the plain loading indicator.
  const retryLoad = useCallback(() => {
    setIsReloading(true);
    reload();
  }, [reload]);

  const refresh = useCallback(async () => {
    const version = (listVersion.current += 1);
    setIsRefreshing(true);
    setIsLoadingMore(false);
    setLoadMoreErrorCode(null);
    try {
      const page = await repository.list(
        toListRequest(filter, undefined, scope)
      );
      if (version !== listVersion.current) return;
      setProducts(page.products);
      setNextCursor(page.nextCursor);
      setRefreshErrorCode(null);
    } catch (error) {
      if (version === listVersion.current) {
        setRefreshErrorCode(productErrorCode(error));
      }
    } finally {
      setIsRefreshing(false);
    }
  }, [repository, filter, scope]);

  const loadMore = useCallback(async () => {
    if (nextCursor === null || isLoadingMore) return;
    const version = listVersion.current;
    setIsLoadingMore(true);
    setLoadMoreErrorCode(null);
    try {
      const page = await repository.list(
        toListRequest(filter, nextCursor, scope)
      );
      if (version !== listVersion.current) return;
      setProducts((current) => appendPage(current, page.products));
      setNextCursor(page.nextCursor);
      setIsLoadingMore(false);
    } catch (error) {
      if (version !== listVersion.current) return;
      setLoadMoreErrorCode(productErrorCode(error));
      setIsLoadingMore(false);
    }
  }, [repository, filter, scope, nextCursor, isLoadingMore]);

  return {
    status,
    errorCode,
    products,
    // For the changes that are applied without loading again.
    setProducts,
    filter,
    changeFilter,
    reload,
    retryLoad,
    isReloading,
    // Pages are left on the server: the sections may still grow.
    hasMorePages: nextCursor !== null,
    isLoadingMore,
    hasLoadMoreFailed: loadMoreErrorCode !== null,
    loadMoreErrorCode,
    loadMore,
    refresh,
    isRefreshing,
    refreshErrorCode,
  };
}
