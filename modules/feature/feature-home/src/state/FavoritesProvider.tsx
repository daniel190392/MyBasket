import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';

import { MAX_FAVORITES } from '../domain/product/favorite';
import { listLots as readLots } from '../domain/actions/listLots';
import { productErrorCode } from '../domain/repository/ProductRepositoryError';
import { useToday } from './useToday';

import type { Favorite, FavoriteDetail } from '../domain/product/favorite';
import type { Product } from '../domain/product/product';
import type { ProductRepository } from '../domain/repository/ProductRepository';
import type { ProductErrorCode } from '../domain/repository/ProductRepositoryError';

import type { ReactNode } from 'react';

// Why the last change of a star did not stay.
export type FavoritesNotice =
  | { kind: 'limit' }
  | { kind: 'failed'; action: 'add' | 'remove'; code: ProductErrorCode };

export interface FavoritesContextValue {
  // False until the favorites are read (or when they are not supported): a
  // star drawn before that could say the opposite of the truth.
  isLoaded: boolean;
  isFavorite: (barcode: string) => boolean;
  // The favorites to show, in the order of the repository; `null` until they
  // are read. One being removed is already out.
  items: Favorite[] | null;
  // Why the last read failed; `items` keeps what was read before.
  loadError: ProductErrorCode | null;
  // The items behind a favorite, read on demand.
  listLots: (barcode: string) => Promise<Product[]>;
  // No room for one more.
  isFull: boolean;
  toggle: (favorite: FavoriteDetail) => void;
  // For a favorite saved by another operation (adding a product).
  remember: (barcode: string) => void;
  notice: FavoritesNotice | null;
  showLimit: () => void;
  clearNotice: () => void;
  refresh: () => Promise<void>;
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

type Pending = { isFavorite: boolean; version: number };

// The one set of favorite barcodes of the app, so every star of a product
// changes at the same time. A change shows at once and is undone if it cannot
// be saved.
export function FavoritesProvider({
  repository,
  children,
}: {
  repository: ProductRepository;
  children: ReactNode;
}) {
  const { favorites } = repository;
  const today = useToday();
  const [saved, setSaved] = useState<ReadonlySet<string> | null>(null);
  const [list, setList] = useState<Favorite[] | null>(null);
  const [loadError, setLoadError] = useState<ProductErrorCode | null>(null);
  // The changes not yet answered, which win over what is saved.
  const [pending, setPending] = useState<Record<string, Pending>>({});
  const [notice, setNotice] = useState<FavoritesNotice | null>(null);
  const writes = useRef(0);
  // Only the latest read counts: an older one may answer after it, with
  // another day or with less than what is saved now.
  const reads = useRef(0);
  // The last tap of each barcode, to drop the failure of one already undone.
  const taps = useRef(new Map<string, number>());
  // The writes of one barcode go one after another, in the order tapped.
  const queues = useRef(new Map<string, Promise<void>>());

  const remember = useCallback((barcode: string) => {
    writes.current += 1;
    setSaved((current) => current && new Set(current).add(barcode));
  }, []);

  const refresh = useCallback(async (): Promise<void> => {
    if (!favorites) return;
    reads.current += 1;
    const readNumber = reads.current;
    const writesBefore = writes.current;
    try {
      const read = await favorites.list(today);
      if (readNumber !== reads.current) return;
      // A write during the read may not be in this answer: ask again.
      if (writes.current !== writesBefore) return await refresh();
      setList(read);
      setSaved(new Set(read.map(({ barcode }) => barcode)));
      setLoadError(null);
    } catch (error) {
      // What was read stays.
      if (readNumber === reads.current) setLoadError(productErrorCode(error));
    }
  }, [favorites, today]);

  useEffect(() => {
    void refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    return () => subscription.remove();
  }, [refresh]);

  const isFavorite = useCallback(
    (barcode: string) =>
      pending[barcode]?.isFavorite ?? saved?.has(barcode) ?? false,
    [pending, saved]
  );

  const toggle = useCallback(
    (favorite: FavoriteDetail) => {
      if (!favorites) return;
      const { barcode } = favorite;
      const next = !isFavorite(barcode);
      writes.current += 1;
      const version = writes.current;
      taps.current.set(barcode, version);
      setNotice(null);
      setPending((current) => ({
        ...current,
        [barcode]: { isFavorite: next, version },
      }));

      const settle = () =>
        setPending((current) => {
          // A later tap of this star is still on its way.
          if (current[barcode]?.version !== version) return current;
          const { [barcode]: _settled, ...rest } = current;
          return rest;
        });

      const write = async () => {
        try {
          await (next ? favorites.add(favorite) : favorites.remove(barcode));
          writes.current += 1;
          setSaved((current) => {
            const changed = new Set(current);
            if (next) changed.add(barcode);
            else changed.delete(barcode);
            return changed;
          });
          // Its stock and place in the list are only known by reading again.
          if (next) void refresh();
        } catch (error) {
          const code = productErrorCode(error);
          if (taps.current.get(barcode) === version) {
            setNotice(
              next && code === 'conflict'
                ? { kind: 'limit' }
                : { kind: 'failed', action: next ? 'add' : 'remove', code }
            );
          }
        }
        settle();
      };
      const queued = queues.current.get(barcode) ?? Promise.resolve();
      queues.current.set(barcode, queued.then(write));
    },
    [favorites, isFavorite, refresh]
  );

  const items = useMemo(
    () => list && list.filter(({ barcode }) => isFavorite(barcode)),
    [list, isFavorite]
  );

  const showLimit = useCallback(() => setNotice({ kind: 'limit' }), []);
  const clearNotice = useCallback(() => setNotice(null), []);
  const listLots = useCallback(
    (barcode: string) => readLots(repository, barcode),
    [repository]
  );

  const isLoaded = favorites !== undefined && saved !== null;
  const isFull = (saved?.size ?? 0) >= MAX_FAVORITES;

  const value = useMemo(
    () => ({
      isLoaded,
      isFavorite,
      items,
      loadError,
      listLots,
      isFull,
      toggle,
      remember,
      notice,
      showLimit,
      clearNotice,
      refresh,
    }),
    [
      isLoaded,
      isFavorite,
      items,
      loadError,
      listLots,
      isFull,
      toggle,
      remember,
      notice,
      showLimit,
      clearNotice,
      refresh,
    ]
  );

  return (
    <FavoritesContext.Provider value={value}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites(): FavoritesContextValue {
  const context = useContext(FavoritesContext);
  if (!context) {
    throw new Error('useFavorites must be used inside a FavoritesProvider');
  }
  return context;
}
