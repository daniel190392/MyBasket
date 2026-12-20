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
  PButton,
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
  textPresets,
  typography,
} from 'ui-components';

import { LoadMoreFooter } from '../../components/LoadMoreFooter';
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
  loadErrorMessage,
  productCountLabel,
  productCountSpoken,
} from '../strings';

import type { ProductCategory } from '../../domain/product/product';

type ProductsScreenProps = {
  onAddProductPress: () => void;
  onEditProductsPress: () => void;
  // The menu belongs to the host: without this event there is no menu button.
  onMenuPress?: () => void;
  // The tab bar covers the bottom inset; without it the screen must.
  hasTabBar: boolean;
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
  onMenuPress,
  hasTabBar,
}: ProductsScreenProps) {
  const {
    status,
    errorCode,
    products,
    filter,
    changeFilter,
    reload,
    hasMorePages,
    isLoadingMore,
    hasLoadMoreFailed,
    loadMore,
    refresh,
    isRefreshing,
    hasRefreshFailed,
    toggleFavorite,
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
    <SafeAreaView
      style={styles.screen}
      edges={hasTabBar ? ['top'] : ['top', 'bottom']}
    >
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
          <Text style={styles.title}>{homeStrings.productsTitle}</Text>
          <View style={styles.headerSpacer} />
          <PMenu
            items={[
              {
                label: editProductsStrings.editMenuItem,
                icon: 'edit',
                onPress: onEditProductsPress,
                isDisabled: products.length === 0,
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

        {status === 'loading' && (
          <View style={styles.centered}>
            <ActivityIndicator color={colors.primaryText} />
          </View>
        )}

        {status === 'error' && (
          <View style={styles.centered}>
            <Text style={styles.message}>{loadErrorMessage(errorCode)}</Text>
            <PButton
              title={homeStrings.retry}
              variant="secondary"
              onPress={reload}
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
                refreshing={isRefreshing}
                onRefresh={refresh}
                colors={[colors.primaryText]}
                tintColor={colors.primaryText}
              />
            }
            ListHeaderComponent={
              hasRefreshFailed ? (
                <Text style={styles.refreshError}>
                  {homeStrings.refreshError}
                </Text>
              ) : null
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
              !isFilterActive(filter) ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyTitle}>
                    {homeStrings.emptyPantryTitle}
                  </Text>
                  <Text style={styles.message}>
                    {homeStrings.emptyPantryCaption}
                  </Text>
                  <PButton
                    title={homeStrings.addFirstProductButton}
                    icon="plus"
                    onPress={onAddProductPress}
                  />
                </View>
              ) : searchedTerm !== '' ? (
                <View style={styles.emptyState}>
                  <Text style={styles.message}>
                    {homeStrings.noSearchResults(searchedTerm)}
                  </Text>
                  <PButton
                    title={homeStrings.clearSearch}
                    accessibilityRole="button"
                    variant="secondary"
                    onPress={clearSearch}
                  />
                </View>
              ) : (
                <Text style={styles.message}>{homeStrings.noResults}</Text>
              )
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
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  message: {
    ...textPresets.caption,
    textAlign: 'center',
  },
  refreshError: {
    ...textPresets.caption,
    color: colors.error,
    textAlign: 'center',
    paddingBottom: spacing.sm,
  },
  emptyState: {
    alignItems: 'center',
    gap: spacing.md,
    paddingTop: spacing.xxl,
  },
  emptyTitle: {
    ...textPresets.title,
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
