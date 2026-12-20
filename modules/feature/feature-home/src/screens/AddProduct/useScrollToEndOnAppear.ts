import { useCallback, useEffect, useRef } from 'react';

import type { ScrollView } from 'react-native';

// Scrolls a form down to its end when something shows up below the last field,
// where the keyboard would cover it. It acts only when `isVisible` goes from
// false to true, and waits for the content to grow: scrolling earlier would
// stop short of the new height.
export function useScrollToEndOnAppear(isVisible: boolean) {
  const scrollRef = useRef<ScrollView>(null);
  const wasVisible = useRef(false);
  const isPending = useRef(false);

  useEffect(() => {
    if (isVisible && !wasVisible.current) isPending.current = true;
    wasVisible.current = isVisible;
  }, [isVisible]);

  const onContentSizeChange = useCallback(() => {
    if (!isPending.current) return;
    isPending.current = false;
    scrollRef.current?.scrollToEnd({ animated: true });
  }, []);

  return { scrollRef, onContentSizeChange };
}
