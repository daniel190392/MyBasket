import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  PChip,
  PFab,
  PIcon,
  PIconButton,
  PMenu,
  PInput,
  PToast,
  controlHeight,
  colors,
  iconSize,
  spacing,
  typography,
} from 'ui-components';

import { LoadMoreFooter } from '../../components/LoadMoreFooter';
import { ListErrorBanner } from './ListErrorBanner';
import { ProductsEmptyState } from './ProductsEmptyState';
import { ProductRow } from '../../components/ProductRow';
import { SectionHeader } from '../../components/SectionHeader';
import { isFilterActive } from '../../domain/actions/productList';
import { useProducts } from '../../state/ProductsProvider';
import { useDebouncedValue } from './useDebouncedValue';
import { useListNotice } from './useListNotice';
import { useScrollToProduct } from './useScrollToProduct';
import { expirationBadge, quantityLabel } from '../productLabels';
import { isSectionIncomplete, productSections } from '../productSections';
import { useNow } from '../useNow';
import {
  categoryLabels,
  editProductsStrings,
  homeStrings,
  productCountLabel,
  productCountSpoken,
} from '../strings';

import type { ProductCategory } from '../../domain/product/product';

type ProductsScreenProps = {
  onAddProductPress: () => void;
  onEditProductsPress: () => void;
  // Switches to the expired tab, for the empty states that point there.
  onViewExpiredPress: () => void;
  // The menu belongs to the host: without this event there is no menu button.
  onMenuPress?: () => void;
};

// Waits for the user to stop typing before asking the backend.
const SEARCH_DEBOUNCE_MS = 300;
// The next page is requested when the end is this many screens away.
const END_REACHED_THRESHOLD = 0.5;
const CATEGORIES = Object.keys(categoryLabels) as ProductCategory[];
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
  const {
    status,
    errorCode,
    products,
    filter,
    changeFilter,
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
  const { toast, hideToast, highlightedId } = useListNotice();
  const [query, setQuery] = useState(filter.query);
  // An emptied field applies at once. Waiting would leave the old term as the
  // debounced one, and typing it again in time would not filter.
  const debouncedQuery = useDebouncedValue(
    query,
    query === '' ? 0 : SEARCH_DEBOUNCE_MS
  );
  const { category } = filter;
  const searchedTerm = filter.query.trim();

  useEffect(() => {
    changeFilter({ query: debouncedQuery });
  }, [debouncedQuery, changeFilter]);

  const handleCategoryPress = (selected: ProductCategory | null) =>
    changeFilter({ category: selected });

  // The filter is changed at once: clearing should not wait for the debounce.
  const clearSearch = () => {
    setQuery('');
    changeFilter({ query: '' });
  };

  const now = useNow(products);
  const sections = useMemo(
    () => productSections(products, now),
    [products, now]
  );
  const { listRef, onScrollToIndexFailed } = useScrollToProduct(
    sections,
    highlightedId
  );

  return (
    // The tab bar covers the bottom inset.
    <SafeAreaView style={styles.screen} edges={['top']}>
      {/* The button is placed from this view, so it stays above the inset. */}
      <View style={styles.content}>
        <View style={styles.header}>
          {onMenuPress && (
            <PIconButton
              icon="menu"
              accessibilityLabel={homeStrings.menuButtonLabel}
              onPress={onMenuPress}
            />
          )}
          <Text style={styles.title} accessibilityRole="header">
            {homeStrings.productsTitle}
          </Text>
          <View style={styles.headerSpacer} />
          <PMenu
            items={[
              {
                label: editProductsStrings.editMenuItem,
                icon: 'edit',
                onPress: onEditProductsPress,
                // Only with products already loaded: there is nothing to edit while the
                // list loads or has failed.
                isDisabled: status !== 'ready' || products.length === 0,
              },
            ]}
            renderTrigger={(open) => (
              <PIconButton
                icon="more"
                accessibilityLabel={editProductsStrings.moreOptionsLabel}
                style={styles.moreButton}
                onPress={open}
              />
            )}
          />
        </View>

        <View style={styles.search}>
          <PInput
            placeholder={homeStrings.searchPlaceholder}
            value={query}
            onChangeText={setQuery}
            leftIcon={
              <PIcon
                name="search"
                size={iconSize.md}
                color={colors.textMuted}
              />
            }
            containerStyle={styles.searchInput}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipsScroll}
          contentContainerStyle={styles.chips}
        >
          <PChip
            label={homeStrings.allCategories}
            isSelected={category === null}
            onPress={() => handleCategoryPress(null)}
          />
          {CATEGORIES.map((candidate) => (
            <PChip
              key={candidate}
              label={categoryLabels[candidate]}
              isSelected={category === candidate}
              onPress={() => handleCategoryPress(candidate)}
            />
          ))}
        </ScrollView>

        {status === 'loading' && !isReloading && (
          <View style={styles.centered}>
            <ActivityIndicator color={colors.primaryText} />
          </View>
        )}

        {(status === 'error' || (status === 'loading' && isReloading)) && (
          <View style={styles.centered}>
            <ListErrorBanner
              code={errorCode}
              hasProducts={false}
              isRetrying={isReloading}
              onRetryPress={retryLoad}
            />
          </View>
        )}

        {status === 'ready' && refreshErrorCode !== null && (
          <View style={styles.refreshBanner}>
            <ListErrorBanner
              code={refreshErrorCode}
              hasProducts
              isRetrying={isRefreshing}
              onRetryPress={refresh}
            />
          </View>
        )}

        {status === 'ready' && (
          <SectionList
            ref={listRef}
            sections={sections}
            keyExtractor={(product) => product.id}
            contentContainerStyle={styles.list}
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
                onClearSearchPress={clearSearch}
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
        )}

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

function ItemSeparator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  headerSpacer: {
    flex: 1,
  },
  // The menu trigger is quiet: the action it opens is not frequent.
  moreButton: {
    backgroundColor: 'transparent',
  },
  title: {
    fontSize: typography.sizes['3xl'],
    fontWeight: typography.weights.bold,
    color: colors.primaryText,
  },
  search: {
    paddingHorizontal: spacing.lg,
  },
  searchInput: {
    marginBottom: spacing.sm,
  },
  // A horizontal ScrollView shrinks by default, and the list below takes the
  // free height, so without this the chips are cut off.
  chipsScroll: {
    flexGrow: 0,
    flexShrink: 0,
  },
  chips: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingBottom: LIST_BOTTOM_CLEARANCE,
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
