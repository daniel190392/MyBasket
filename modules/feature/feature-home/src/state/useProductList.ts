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
  const [hasRefreshFailed, setHasRefreshFailed] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [filter, setFilter] = useState<ProductFilter>(NO_FILTER);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasLoadMoreFailed, setHasLoadMoreFailed] = useState(false);
  const [reloadCount, setReloadCount] = useState(0);
  // Counts the times the list starts again, so an answer to a request made
  // for an older list (another filter, a refresh) is thrown away.
  const listVersion = useRef(0);

  useEffect(() => {
    let isCancelled = false;
    listVersion.current += 1;
    setStatus('loading');
    setIsLoadingMore(false);
    setHasLoadMoreFailed(false);

    repository
      .list(toListRequest(filter, undefined, scope))
      .then((page) => {
        if (isCancelled) return;
        setProducts(page.products);
        setNextCursor(page.nextCursor);
        setStatus('ready');
      })
      .catch((error: unknown) => {
        if (isCancelled) return;
        setErrorCode(productErrorCode(error));
        setStatus('error');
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

  const refresh = useCallback(async () => {
    const version = (listVersion.current += 1);
    setIsRefreshing(true);
    setHasRefreshFailed(false);
    setIsLoadingMore(false);
    setHasLoadMoreFailed(false);
    try {
      const page = await repository.list(
        toListRequest(filter, undefined, scope)
      );
      if (version !== listVersion.current) return;
      setProducts(page.products);
      setNextCursor(page.nextCursor);
    } catch {
      if (version === listVersion.current) setHasRefreshFailed(true);
    } finally {
      setIsRefreshing(false);
    }
  }, [repository, filter, scope]);

  const loadMore = useCallback(async () => {
    if (nextCursor === null || isLoadingMore) return;
    const version = listVersion.current;
    setIsLoadingMore(true);
    setHasLoadMoreFailed(false);
    try {
      const page = await repository.list(
        toListRequest(filter, nextCursor, scope)
      );
      if (version !== listVersion.current) return;
      setProducts((current) => appendPage(current, page.products));
      setNextCursor(page.nextCursor);
      setIsLoadingMore(false);
    } catch {
      if (version !== listVersion.current) return;
      setHasLoadMoreFailed(true);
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
    // Pages are left on the server: the sections may still grow.
    hasMorePages: nextCursor !== null,
    isLoadingMore,
    hasLoadMoreFailed,
    loadMore,
    refresh,
    isRefreshing,
    hasRefreshFailed,
  };
}
