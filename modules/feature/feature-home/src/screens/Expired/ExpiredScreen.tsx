import React from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  PBanner,
  PDialog,
  PToast,
  colors,
  spacing,
  textPresets,
} from 'ui-components';

import { LoadMoreFooter } from '../../components/LoadMoreFooter';
import { ProductRow } from '../../components/ProductRow';
import { ListErrorBanner } from '../Products/ListErrorBanner';
import { useProducts } from '../../state/ProductsProvider';
import { expirationBadge, quantityLabel } from '../productLabels';
import { expiredStrings, removeErrorMessage } from '../strings';
import { useNow } from '../useNow';
import { ExpiredHeader } from './ExpiredHeader';
import { RemoveLoadedBanner, RemoveLoadedDialog } from './RemoveLoadedNotices';
import { useExpiredRemoval } from './useExpiredRemoval';
import { useRemoveLoadedExpired } from './useRemoveLoadedExpired';

const END_REACHED_THRESHOLD = 0.5;

type ExpiredScreenProps = {
  onMenuPress?: () => void;
};

// The products past their date, latest first. They can only be removed.
export function ExpiredScreen({ onMenuPress }: ExpiredScreenProps) {
  const { expired } = useProducts();
  const removal = useExpiredRemoval();
  const removeLoaded = useRemoveLoadedExpired();
  const now = useNow(expired.products);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.content}>
        <ExpiredHeader
          onMenuPress={onMenuPress}
          onRemoveProductsPress={removeLoaded.ask}
          isRemoveProductsDisabled={!removeLoaded.canStart}
        />

        {(removeLoaded.phase.step === 'removing' || removeLoaded.failure) && (
          <View style={styles.banner}>
            <RemoveLoadedBanner removal={removeLoaded} />
          </View>
        )}

        {removal.failureCode && (
          <View style={styles.banner}>
            <PBanner
              variant="danger"
              icon="alertTriangle"
              message={removeErrorMessage(removal.failureCode)}
            />
          </View>
        )}

        {expired.status === 'loading' && !expired.isReloading && (
          <View style={styles.centered}>
            <ActivityIndicator color={colors.primaryText} />
          </View>
        )}

        {(expired.status === 'error' ||
          (expired.status === 'loading' && expired.isReloading)) && (
          // Never "no expired products": nothing is known yet.
          <View style={styles.centered}>
            <ListErrorBanner
              code={expired.errorCode}
              hasProducts={false}
              isRetrying={expired.isReloading}
              onRetryPress={expired.retryLoad}
            />
          </View>
        )}

        {expired.status === 'ready' && expired.refreshErrorCode !== null && (
          <View style={styles.refreshBanner}>
            <ListErrorBanner
              code={expired.refreshErrorCode}
              hasProducts
              isRetrying={expired.isRefreshing}
              onRetryPress={expired.refresh}
            />
          </View>
        )}

        {expired.status === 'ready' && (
          <FlatList
            data={expired.products}
            keyExtractor={(product) => product.id}
            contentContainerStyle={styles.list}
            ItemSeparatorComponent={ItemSeparator}
            refreshControl={
              <RefreshControl
                refreshing={
                  expired.isRefreshing && expired.refreshErrorCode === null
                }
                onRefresh={removeLoaded.isBusy ? undefined : expired.refresh}
                colors={[colors.primaryText]}
                tintColor={colors.primaryText}
              />
            }
            onEndReached={
              expired.hasLoadMoreFailed ? undefined : expired.loadMore
            }
            onEndReachedThreshold={END_REACHED_THRESHOLD}
            ListFooterComponent={
              <LoadMoreFooter
                isLoading={expired.isLoadingMore}
                hasFailed={expired.hasLoadMoreFailed}
                onRetryPress={expired.loadMore}
              />
            }
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={styles.emptyTitle}>
                  {expiredStrings.emptyTitle}
                </Text>
                <Text style={styles.message}>
                  {expiredStrings.emptyCaption}
                </Text>
              </View>
            }
            renderItem={({ item }) => (
              <ProductRow
                name={item.name}
                quantityLabel={quantityLabel(item.quantity)}
                expiration={expirationBadge(item, now)}
                // One at a time is off while a group is being removed.
                removal={
                  removeLoaded.isBusy
                    ? undefined
                    : {
                        accessibilityLabel: expiredStrings.removeLabel(
                          item.name
                        ),
                        onPress: () => removal.askToRemove(item),
                      }
                }
              />
            )}
          />
        )}

        <PToast
          message={removal.toast?.message ?? null}
          messageId={removal.toast?.id}
          onHide={removal.hideToast}
          style={styles.toast}
        />
        <PToast
          message={removeLoaded.toast?.message ?? null}
          messageId={removeLoaded.toast?.id}
          onHide={removeLoaded.hideToast}
          style={styles.toast}
        />
      </View>
      <RemoveLoadedDialog removal={removeLoaded} />

      <PDialog
        isVisible={removal.pendingProduct !== null}
        variant="destructive"
        title={expiredStrings.removeTitle}
        message={expiredStrings.removeMessage(
          removal.pendingProduct?.name ?? ''
        )}
        safeLabel={expiredStrings.cancel}
        onSafePress={removal.cancel}
        actionLabel={expiredStrings.remove}
        onActionPress={removal.confirm}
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
  content: {
    flex: 1,
  },
  banner: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  refreshBanner: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  separator: {
    height: spacing.sm,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  message: {
    ...textPresets.caption,
    textAlign: 'center',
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
    bottom: spacing.lg,
  },
});
