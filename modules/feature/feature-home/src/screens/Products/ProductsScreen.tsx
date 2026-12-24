import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PFab, PToast, controlHeight, colors, spacing } from 'ui-components';

import { useProducts } from '../../state/ProductsProvider';
import { homeStrings } from '../strings';
import { CategoryFilter } from './CategoryFilter';
import { FavoritesNoticeBanner } from './FavoritesNoticeBanner';
import { ProductList } from './ProductList';
import { ProductSearchField } from './ProductSearchField';
import { ProductsHeader } from './ProductsHeader';
import { useListNotice } from './useListNotice';
import { useProductSearch } from './useProductSearch';

type ProductsScreenProps = {
  onAddProductPress: () => void;
  onEditProductsPress: () => void;
  // Switches to the expired tab, for the empty states that point there.
  onViewExpiredPress: () => void;
  // The menu belongs to the host: without this event there is no menu button.
  onMenuPress?: () => void;
};

// The toast sits above the button: its bottom edge clears the button and the
// gap over it.
const TOAST_BOTTOM = spacing.lg + controlHeight.md + spacing.md;
// Keeps the last row above the floating button and the toast, so a product
// that was just added at the end of the list is not hidden behind either.
const LIST_BOTTOM_CLEARANCE = TOAST_BOTTOM + controlHeight.md + spacing.lg;

export function ProductsScreen({
  onAddProductPress,
  onEditProductsPress,
  onViewExpiredPress,
  onMenuPress,
}: ProductsScreenProps) {
  const { status, products, filter, changeFilter } = useProducts();
  const { toast, hideToast, highlightedId } = useListNotice();
  const { query, setQuery, searchedTerm, clearSearch } = useProductSearch(
    filter.query,
    changeFilter
  );

  return (
    // The tab bar covers the bottom inset.
    <SafeAreaView style={styles.screen} edges={['top']}>
      {/* The button is placed from this view, so it stays above the inset. */}
      <View style={styles.content}>
        <ProductsHeader
          onMenuPress={onMenuPress}
          onEditProductsPress={onEditProductsPress}
          isEditDisabled={status !== 'ready' || products.length === 0}
        />
        <ProductSearchField value={query} onChangeText={setQuery} />
        <CategoryFilter
          category={filter.category}
          onCategoryPress={(category) => changeFilter({ category })}
        />
        <FavoritesNoticeBanner />
        <ProductList
          searchedTerm={searchedTerm}
          highlightedId={highlightedId}
          bottomClearance={LIST_BOTTOM_CLEARANCE}
          onAddProductPress={onAddProductPress}
          onViewExpiredPress={onViewExpiredPress}
          onClearSearchPress={clearSearch}
        />

        <PToast
          message={toast?.message ?? null}
          messageId={toast?.id}
          onHide={hideToast}
          style={styles.toast}
        />

        <View style={styles.fab}>
          <PFab
            label={homeStrings.addProductButton}
            icon="plus"
            onPress={onAddProductPress}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
  },
  toast: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: TOAST_BOTTOM,
  },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
  },
});
