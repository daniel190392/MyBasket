import { useRef } from 'react';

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

// Brings the first field with an error into view when it is not.
export function useFieldPositions(
  scrollRef: React.RefObject<ScrollView | null>
) {
  const positions = useRef<Partial<Record<ProductFormField, number>>>({});
  const offset = useRef(0);
  const height = useRef(0);

  const measureField =
    (field: ProductFormField) => (event: LayoutChangeEvent) => {
      positions.current[field] = event.nativeEvent.layout.y;
    };

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    offset.current = event.nativeEvent.contentOffset.y;
  };

  const onLayout = (event: LayoutChangeEvent) => {
    height.current = event.nativeEvent.layout.height;
  };

  const showFirstError = (errors: ProductFormErrors) => {
    const field = FIELD_ORDER.find((candidate) => errors[candidate]);
    const top = field === undefined ? undefined : positions.current[field];
    if (top === undefined) return;
    const isInView =
      top >= offset.current && top < offset.current + height.current;
    if (!isInView) {
      scrollRef.current?.scrollTo({ y: top - spacing.lg, animated: true });
    }
  };

  return { measureField, onScroll, onLayout, showFirstError };
}
