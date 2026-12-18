import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { motion } from 'ui-components';

import { useProducts } from '../../state/ProductsProvider';

type Toast = { message: string; id: number };

// The confirmation another screen left for the list: a toast and, when it is
// about a product, the product to highlight for as long as the toast lasts.
export function useListNotice() {
  const { takeNotice } = useProducts();
  const [toast, setToast] = useState<Toast | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  // Taken when the list is in front, not when it is posted: the screen that
  // posts it is still on top then, and the announcement would be cut off.
  useFocusEffect(
    useCallback(() => {
      const notice = takeNotice();
      let timer: ReturnType<typeof setTimeout> | undefined;
      if (notice) {
        // The id restarts the toast time even if the text is the same.
        setToast((current) => ({
          message: notice.message,
          id: (current?.id ?? 0) + 1,
        }));
        if (notice.highlightProductId) {
          setHighlightedId(notice.highlightProductId);
          timer = setTimeout(
            () => setHighlightedId(null),
            motion.duration.toast
          );
        }
      }
      // Leaving the list drops the confirmation: it does not come back.
      return () => {
        if (timer !== undefined) clearTimeout(timer);
        setToast(null);
        setHighlightedId(null);
      };
    }, [takeNotice])
  );

  const hideToast = useCallback(() => setToast(null), []);

  return { toast, hideToast, highlightedId };
}
