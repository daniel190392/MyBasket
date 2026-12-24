import React, { useRef, useState } from 'react';
import {
  AccessibilityInfo,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  PBanner,
  PButton,
  PIcon,
  PIconButton,
  PToast,
  colors,
  connectionErrorCopy,
  iconSize,
  spacing,
  textPresets,
} from 'ui-components';

import { ListSkeleton } from '../../components/ListSkeleton';
import { ProductRow } from '../../components/ProductRow';
import { ListError } from '../Products/ListError';
import { FavoritesNoticeBanner } from '../Products/FavoritesNoticeBanner';
import { homeStrings } from '../strings';
import { useNow } from '../useNow';
import {
  favoriteBadge,
  favoriteDetailLine,
  favoriteSpokenLabel,
} from './favoriteLabels';
import { LotsSheet } from './LotsSheet';
import { favoritesTabStrings } from './strings';
import { useFavoritesScreen } from './useFavoritesScreen';

import type { Favorite, FavoriteDetail } from '../../domain/product/favorite';

type FavoritesScreenProps = {
  onAddLot: (prefill: FavoriteDetail) => void;
  onViewPantryPress: () => void;
  onMenuPress?: () => void;
};

// The products kept, with what is left of each. It shows what to restock even
// when there is none.
export function FavoritesScreen({
  onAddLot,
  onViewPantryPress,
  onMenuPress,
}: FavoritesScreenProps) {
  const { favorites, toast, hideToast, remove, undo, reload, isReloading } =
    useFavoritesScreen();
  const { items, loadError } = favorites;
  const now = useNow(items);
  // A failed read with nothing to show is an error, never "no favorites".
  const hasNothing = items === null || items.length === 0;
  const [openFavorite, setOpenFavorite] = useState<Favorite | null>(null);
  const [isPulling, setIsPulling] = useState(false);
  // Where the screen reader goes back to, and the form to open, once the panel
  // is gone.
  const openedRow = useRef<number | null>(null);
  const lotToAdd = useRef<FavoriteDetail | null>(null);

  const openRow = (favorite: Favorite, node: number | null) => {
    openedRow.current = node;
    // Without any item there is nothing to list: straight to the form.
    if (favorite.totalStock === 0 && !favorite.isExpired) onAddLot(favorite);
    else setOpenFavorite(favorite);
  };

  const handleSheetClosed = () => {
    const prefill = lotToAdd.current;
    lotToAdd.current = null;
    if (prefill) onAddLot(prefill);
    else if (openedRow.current) {
      AccessibilityInfo.setAccessibilityFocus(openedRow.current);
    }
  };

  const pull = async () => {
    setIsPulling(true);
    await reload();
    setIsPulling(false);
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        {onMenuPress && (
          <PIconButton
            icon="menu"
            accessibilityLabel={homeStrings.menuButtonLabel}
            onPress={onMenuPress}
          />
        )}
        <Text style={styles.title} accessibilityRole="header">
          {favoritesTabStrings.title}
        </Text>
      </View>

      <View style={styles.content}>
        <FavoritesNoticeBanner />

        {items === null && loadError === null && <ListSkeleton />}

        {/* Never "no favorites": nothing is known yet. */}
        {hasNothing && loadError !== null && (
          <View style={styles.centered}>
            <PBanner
              variant="danger"
              icon="alertTriangle"
              message={favoritesTabStrings.loadError(loadError)}
              {...(loadError !== 'unauthorized' && {
                actionLabel: favoritesTabStrings.retry,
                onActionPress: reload,
                isActionLoading: isReloading,
              })}
            />
          </View>
        )}

        {!hasNothing && loadError !== null && (
          <View style={styles.refreshBanner}>
            {loadError === 'offline' ? (
              <PBanner
                variant="warning"
                icon={connectionErrorCopy.icon}
                message={favoritesTabStrings.offlineWithData}
                actionLabel={favoritesTabStrings.retry}
                onActionPress={reload}
                isActionLoading={isReloading}
              />
            ) : (
              <ListError
                code={loadError}
                hasProducts
                isRetrying={isReloading}
                onRetryPress={reload}
              />
            )}
          </View>
        )}

        {items !== null && !(hasNothing && loadError !== null) && (
          <FlatList
            data={items}
            keyExtractor={(favorite) => favorite.barcode}
            contentContainerStyle={styles.list}
            ItemSeparatorComponent={ItemSeparator}
            refreshControl={
              <RefreshControl
                refreshing={isPulling}
                onRefresh={pull}
                colors={[colors.primaryText]}
                tintColor={colors.primaryText}
              />
            }
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <PIcon
                  name="star"
                  size={iconSize.xl}
                  color={colors.primaryText}
                />
                <Text style={styles.emptyTitle}>
                  {favoritesTabStrings.emptyTitle}
                </Text>
                <Text style={styles.emptyCaption}>
                  {favoritesTabStrings.emptyCaption}
                </Text>
                <PButton
                  title={favoritesTabStrings.goToPantry}
                  variant="secondary"
                  onPress={onViewPantryPress}
                />
              </View>
            }
            renderItem={({ item }) => (
              <ProductRow
                name={item.name}
                quantityLabel={favoriteDetailLine(item)}
                expiration={favoriteBadge(item, now)}
                note={
                  item.isExpired ? favoritesTabStrings.expiredNote : undefined
                }
                accessibilityLabel={favoriteSpokenLabel(item, now)}
                accessibilityHint={
                  item.totalStock === 0 && !item.isExpired
                    ? favoritesTabStrings.addHint(item.name)
                    : favoritesTabStrings.lotsHint(item.name)
                }
                onPress={(node) => openRow(item, node)}
                favorite={{
                  isFavorite: true,
                  accessibilityLabel: homeStrings.removeFavoriteLabel(
                    item.name
                  ),
                  onPress: () => remove(item),
                }}
              />
            )}
          />
        )}

        <PToast
          message={toast?.message ?? null}
          messageId={toast?.id}
          onHide={hideToast}
          {...(toast?.undo && {
            actionLabel: favoritesTabStrings.undo,
            onActionPress: undo,
          })}
          style={styles.toast}
        />
      </View>

      <LotsSheet
        favorite={openFavorite}
        now={now}
        onClose={() => setOpenFavorite(null)}
        onClosed={handleSheetClosed}
        onAddLotPress={() => {
          lotToAdd.current = openFavorite;
          setOpenFavorite(null);
        }}
      />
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  title: {
    ...textPresets.screenTitle,
  },
  content: {
    flex: 1,
  },
  refreshBanner: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  list: {
    // Room for the shadow of the first card.
    paddingTop: spacing.xs,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  separator: {
    height: spacing.sm,
  },
  emptyState: {
    alignItems: 'center',
    gap: spacing.md,
    paddingTop: spacing.xxl,
  },
  emptyTitle: {
    ...textPresets.title,
    textAlign: 'center',
  },
  emptyCaption: {
    ...textPresets.caption,
    textAlign: 'center',
  },
  toast: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg,
  },
});
