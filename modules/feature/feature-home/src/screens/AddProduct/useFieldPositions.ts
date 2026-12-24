import { useCallback, useRef } from 'react';

import { spacing } from 'ui-components';

import type {
  ProductFormErrors,
  ProductFormField,
} from '../../domain/actions/productForm';
import type {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
} from 'react-native';

// Top to bottom, as the form shows them.
const FIELD_ORDER: ProductFormField[] = [
  'name',
  'count',
  'expirationDate',
  'content',
];

type Position = { top: number; height: number };

// Brings a field of the form into view when it is not whole on screen: the
// first one with an error, or one that has just grown.
export function useFieldPositions(
  scrollRef: React.RefObject<ScrollView | null>
) {
  const positions = useRef<Partial<Record<ProductFormField, Position>>>({});
  const offset = useRef(0);
  const viewport = useRef(0);
  const pending = useRef<ProductFormField | null>(null);

  const reveal = useCallback(
    (field: ProductFormField) => {
      const position = positions.current[field];
      if (position === undefined) return;
      const { top, height } = position;
      const bottom = top + height;
      const isAbove = top < offset.current;
      if (!isAbove && bottom <= offset.current + viewport.current) return;
      // A field taller than the screen shows its start.
      const y =
        isAbove || height > viewport.current
          ? top - spacing.lg
          : bottom - viewport.current + spacing.lg;
      scrollRef.current?.scrollTo({ y, animated: true });
    },
    [scrollRef]
  );

  const measureField =
    (field: ProductFormField) => (event: LayoutChangeEvent) => {
      const { y, height } = event.nativeEvent.layout;
      positions.current[field] = { top: y, height };
      if (pending.current !== field) return;
      pending.current = null;
      reveal(field);
    };

  // For a field about to grow: it is revealed once it has its new size.
  const revealOnResize = useCallback((field: ProductFormField) => {
    pending.current = field;
  }, []);

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    offset.current = event.nativeEvent.contentOffset.y;
  };

  const onLayout = (event: LayoutChangeEvent) => {
    viewport.current = event.nativeEvent.layout.height;
  };

  const showFirstError = (errors: ProductFormErrors) => {
    const field = FIELD_ORDER.find((candidate) => errors[candidate]);
    if (field !== undefined) reveal(field);
  };

  return { measureField, onScroll, onLayout, showFirstError, revealOnResize };
}
