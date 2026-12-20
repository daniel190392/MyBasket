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
  PIconButton,
  PToast,
  colors,
  spacing,
  textPresets,
  typography,
} from 'ui-components';

import { LoadMoreFooter } from '../../components/LoadMoreFooter';
import { ProductRow } from '../../components/ProductRow';
import { useProducts } from '../../state/ProductsProvider';
import { expirationBadge, quantityLabel } from '../productLabels';
import {
  expiredLoadErrorMessage,
  expiredStrings,
  homeStrings,
  removeErrorMessage,
} from '../strings';
import { useNow } from '../useNow';
import { useExpiredRemoval } from './useExpiredRemoval';

const END_REACHED_THRESHOLD = 0.5;

type ExpiredScreenProps = {
  onMenuPress?: () => void;
};

// The products past their date, latest first. They can only be removed.
export function ExpiredScreen({ onMenuPress }: ExpiredScreenProps) {
  const { expired } = useProducts();
  const removal = useExpiredRemoval();
  const now = useNow(expired.products);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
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
            {expiredStrings.title}
          </Text>
        </View>

        {removal.failureCode && (
          <View style={styles.banner}>
            <PBanner
              variant="danger"
              icon="alertTriangle"
              message={removeErrorMessage(removal.failureCode)}
            />
          </View>
        )}

        {expired.status === 'loading' && (
          <View style={styles.centered}>
            <ActivityIndicator color={colors.primaryText} />
          </View>
        )}

        {expired.status === 'error' && (
          // Never "no expired products": nothing is known yet.
          <View style={styles.centered}>
            <PBanner
              variant="danger"
              icon="alertTriangle"
              message={expiredLoadErrorMessage(expired.errorCode)}
              actionLabel={homeStrings.retry}
              onActionPress={expired.reload}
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
                refreshing={expired.isRefreshing}
                onRefresh={expired.refresh}
                colors={[colors.primaryText]}
                tintColor={colors.primaryText}
              />
            }
            ListHeaderComponent={
              expired.hasRefreshFailed ? (
                <View style={styles.refreshBanner}>
                  <PBanner
                    variant="warning"
                    icon="alertTriangle"
                    message={homeStrings.refreshError}
                  />
                </View>
              ) : null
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
                removal={{
                  accessibilityLabel: expiredStrings.removeLabel(item.name),
                  onPress: () => removal.askToRemove(item),
                }}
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
      </View>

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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  title: {
    fontSize: typography.sizes['3xl'],
    fontWeight: typography.weights.bold,
    color: colors.primaryText,
  },
  banner: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  refreshBanner: {
    paddingBottom: spacing.sm,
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
