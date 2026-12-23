import React, { useMemo } from 'react';
import { RefreshControl, SectionList, StyleSheet, View } from 'react-native';
import { colors, spacing } from 'ui-components';

import { ListSkeleton } from '../../components/ListSkeleton';
import { LoadMoreFooter } from '../../components/LoadMoreFooter';
import { ProductRow } from '../../components/ProductRow';
import { SectionHeader } from '../../components/SectionHeader';
import { isFilterActive } from '../../domain/actions/productList';
import { useProducts } from '../../state/ProductsProvider';
import { expirationBadge, quantityLabel } from '../productLabels';
import { isSectionIncomplete, productSections } from '../productSections';
import { useNow } from '../useNow';
import { homeStrings, productCountLabel, productCountSpoken } from '../strings';
import { ListErrorBanner } from './ListErrorBanner';
import { ProductsEmptyState } from './ProductsEmptyState';
import { useScrollToProduct } from './useScrollToProduct';

// The next page is requested when the end is this many screens away.
const END_REACHED_THRESHOLD = 0.5;

type ProductListProps = {
  searchedTerm: string;
  highlightedId: string | null;
  // Keeps the last row above whatever floats over the list.
  bottomClearance: number;
  onAddProductPress: () => void;
  onViewExpiredPress: () => void;
  onClearSearchPress: () => void;
};

// What the screen shows under the filters: the skeleton, the error, or the
// list with its sections and empty states.
export function ProductList({
  searchedTerm,
  highlightedId,
  bottomClearance,
  onAddProductPress,
  onViewExpiredPress,
  onClearSearchPress,
}: ProductListProps) {
  const {
    status,
    errorCode,
    products,
    filter,
    retryLoad,
    hasMorePages,
    isLoadingMore,
    hasLoadMoreFailed,
    loadMore,
    refresh,
    isRefreshing,
    refreshErrorCode,
    isReloading,
    toggleFavorite,
    hasExpired,
  } = useProducts();
  const now = useNow(products);
  const sections = useMemo(
    () => productSections(products, now),
    [products, now]
  );
  const { listRef, onScrollToIndexFailed } = useScrollToProduct(
    sections,
    highlightedId
  );

  if (status === 'loading' && !isReloading) return <ListSkeleton />;

  if (status !== 'ready') {
    return (
      <View style={styles.centered}>
        <ListErrorBanner
          code={errorCode}
          hasProducts={false}
          isRetrying={isReloading}
          onRetryPress={retryLoad}
        />
      </View>
    );
  }

  return (
    <>
      {refreshErrorCode !== null && (
        <View style={styles.refreshBanner}>
          <ListErrorBanner
            code={refreshErrorCode}
            hasProducts
            isRetrying={isRefreshing}
            onRetryPress={refresh}
          />
        </View>
      )}
      <SectionList
        ref={listRef}
        sections={sections}
        keyExtractor={(product) => product.id}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: bottomClearance },
        ]}
        // Lets a button of the list work with the keyboard open.
        keyboardShouldPersistTaps="handled"
        ItemSeparatorComponent={ItemSeparator}
        refreshControl={
          <RefreshControl
            // The banner shows its own busy indicator while it retries.
            refreshing={isRefreshing && refreshErrorCode === null}
            onRefresh={refresh}
            colors={[colors.primaryText]}
            tintColor={colors.primaryText}
          />
        }
        onEndReached={hasLoadMoreFailed ? undefined : loadMore}
        onEndReachedThreshold={END_REACHED_THRESHOLD}
        ListFooterComponent={
          <LoadMoreFooter
            isLoading={isLoadingMore}
            hasFailed={hasLoadMoreFailed}
            onRetryPress={loadMore}
          />
        }
        ListEmptyComponent={
          <ProductsEmptyState
            searchedTerm={searchedTerm}
            isFilterActive={isFilterActive(filter)}
            hasExpired={hasExpired}
            onAddProductPress={onAddProductPress}
            onViewExpiredPress={onViewExpiredPress}
            onClearSearchPress={onClearSearchPress}
          />
        }
        onScrollToIndexFailed={onScrollToIndexFailed}
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) => {
          const count = section.data.length;
          const isIncomplete = isSectionIncomplete(
            sections,
            sections.indexOf(section),
            hasMorePages
          );
          return (
            <SectionHeader
              title={section.title}
              countLabel={productCountLabel(count, isIncomplete)}
              spokenCount={productCountSpoken(count, isIncomplete)}
            />
          );
        }}
        renderItem={({ item }) => (
          <ProductRow
            name={item.name}
            isHighlighted={item.id === highlightedId}
            quantityLabel={quantityLabel(item.quantity)}
            expiration={expirationBadge(item, now)}
            favorite={
              toggleFavorite && {
                isFavorite: item.isFavorite,
                accessibilityLabel: item.isFavorite
                  ? homeStrings.removeFavoriteLabel
                  : homeStrings.addFavoriteLabel,
                onPress: () => toggleFavorite(item.id),
              }
            }
          />
        )}
      />
    </>
  );
}

function ItemSeparator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  list: {
    paddingHorizontal: spacing.lg,
  },
  separator: {
    height: spacing.sm,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  refreshBanner: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
});
