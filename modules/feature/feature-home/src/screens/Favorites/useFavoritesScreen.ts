import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { useFavorites } from '../../state/FavoritesProvider';
import { useProducts } from '../../state/ProductsProvider';
import { favoritesTabStrings } from './strings';

import type { Favorite } from '../../domain/product/favorite';

type Toast = { message: string; id: number; undo?: Favorite };

// Keeping the tab up to date and the confirmations it shows.
export function useFavoritesScreen() {
  const favorites = useFavorites();
  const { takeNotice } = useProducts();
  const { refresh } = favorites;
  const [toast, setToast] = useState<Toast | null>(null);
  const [isReloading, setIsReloading] = useState(false);

  const show = useCallback(
    (message: string, undo?: Favorite) =>
      setToast((current) => ({ message, undo, id: (current?.id ?? 0) + 1 })),
    []
  );

  // Stock changes elsewhere, so every visit reads again, keeping the list. It
  // also takes what the add form left when it was opened from here.
  useFocusEffect(
    useCallback(() => {
      void refresh();
      const notice = takeNotice();
      if (notice) show(notice.message);
      return () => setToast(null);
    }, [refresh, takeNotice, show])
  );

  const reload = async () => {
    setIsReloading(true);
    await refresh();
    setIsReloading(false);
  };

  const remove = (favorite: Favorite) => {
    favorites.toggle(favorite);
    show(favoritesTabStrings.removed, favorite);
  };

  const undo = () => {
    const removed = toast?.undo;
    setToast(null);
    if (removed && !favorites.isFavorite(removed.barcode)) {
      favorites.toggle(removed);
    }
  };

  const hideToast = useCallback(() => setToast(null), []);

  // A removal that failed, or was undone elsewhere, is no longer news.
  const isOutdated =
    toast?.undo !== undefined && favorites.isFavorite(toast.undo.barcode);

  return {
    favorites,
    toast: isOutdated ? null : toast,
    hideToast,
    remove,
    undo,
    reload,
    isReloading,
  };
}
