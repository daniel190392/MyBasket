import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, usePreventRemove } from '@react-navigation/native';

import {
  PButton,
  PDialog,
  PToast,
  colors,
  spacing,
  textPresets,
} from 'ui-components';

import { LoadMoreFooter } from '../../components/LoadMoreFooter';
import { EditableProductRow } from '../../components/EditableProductRow';
import { SectionHeader } from '../../components/SectionHeader';
import { SubmitErrorDialog } from '../../components/SubmitErrorDialog';
import {
  currentCount,
  isCountChanged,
  isRemoved,
} from '../../domain/actions/editChanges';
import { useProducts } from '../../state/ProductsProvider';
import {
  expirationBadge,
  quantityLabel,
  quantityUnitLabel,
} from '../productLabels';
import { isSectionIncomplete, productSections } from '../productSections';
import { useNow } from '../useNow';
import {
  editProductsStrings,
  productCountLabel,
  productCountSpoken,
} from '../strings';
import { useEditProducts } from './useEditProducts';

import type { NavigationAction } from '@react-navigation/native';

// The next page is requested when the end is this many screens away.
const END_REACHED_THRESHOLD = 0.5;

type EditProductsScreenProps = {
  onSaved: () => void;
};

export function EditProductsScreen({ onSaved }: EditProductsScreenProps) {
  const navigation = useNavigation();
  const {
    products,
    hasMorePages,
    isLoadingMore,
    hasLoadMoreFailed,
    loadMoreErrorCode,
    loadMore,
  } = useProducts();
  const edit = useEditProducts();

  const now = useNow(products);
  const sections = useMemo(
    () => productSections(products, now),
    [products, now]
  );

  // Leaving with edits that were not saved asks first: the blocked exit waits
  // here while the dialog is open.
  const [blockedExit, setBlockedExit] = useState<NavigationAction | null>(null);
  usePreventRemove(edit.changeCount > 0 && !edit.isSaved, ({ data }) => {
    setBlockedExit(data.action);
  });
  const keepEditing = () => setBlockedExit(null);
  const discard = () => {
    if (blockedExit) navigation.dispatch(blockedExit);
    setBlockedExit(null);
  };

  const onSavedRef = useRef(onSaved);
  onSavedRef.current = onSaved;
  useEffect(() => {
    if (edit.isSaved) onSavedRef.current();
  }, [edit.isSaved]);

  return (
    <View style={styles.screen}>
      {/* The toast floats over the list, so it sits right above the save
          bar whatever its height, without moving it. */}
      <View style={styles.content}>
        <SectionList
          sections={sections}
          keyExtractor={(product) => product.id}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={ItemSeparator}
          stickySectionHeadersEnabled={false}
          onEndReached={hasLoadMoreFailed ? undefined : loadMore}
          onEndReachedThreshold={END_REACHED_THRESHOLD}
          ListFooterComponent={
            <LoadMoreFooter
              isLoading={isLoadingMore}
              errorCode={loadMoreErrorCode}
              onRetryPress={loadMore}
            />
          }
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
          renderItem={({ item }) => {
            const count = currentCount(edit.changes, item);
            return (
              <EditableProductRow
                name={item.name}
                count={count}
                unitLabel={quantityUnitLabel(item.quantity, count)}
                isCountChanged={isCountChanged(edit.changes, item.id)}
                changedCountAccessibilityLabel={editProductsStrings.changedCount(
                  count
                )}
                isRemoved={isRemoved(edit.changes, item.id)}
                removedQuantityLabel={quantityLabel(item.quantity)}
                expiration={expirationBadge(item, now)}
                removedBadgeLabel={editProductsStrings.willBeRemoved}
                undoRemovalLabel={editProductsStrings.undoRemoval}
                decreaseAccessibilityLabel={editProductsStrings.decreaseLabel(
                  item.name
                )}
                increaseAccessibilityLabel={editProductsStrings.increaseLabel(
                  item.name
                )}
                removeAccessibilityLabel={editProductsStrings.removeLabel(
                  item.name
                )}
                onDecreasePress={() => edit.changeProductCount(item, count - 1)}
                onIncreasePress={() => edit.changeProductCount(item, count + 1)}
                onRemovalTogglePress={() => edit.toggleProductRemoval(item.id)}
              />
            );
          }}
        />

        <PToast
          variant="info"
          message={edit.toast?.message ?? null}
          messageId={edit.toast?.id}
          onHide={edit.hideToast}
          style={styles.toast}
        />
      </View>

      <SafeAreaView edges={['bottom']} style={styles.saveBar}>
        {edit.changeCount > 0 && (
          <Text style={styles.pendingChanges}>
            {editProductsStrings.pendingChanges(edit.changeCount)}
          </Text>
        )}
        <PButton
          title={editProductsStrings.save(edit.changeCount)}
          isDisabled={edit.changeCount === 0}
          isLoading={edit.isSaving}
          onPress={edit.save}
        />
      </SafeAreaView>

      <SubmitErrorDialog
        errorCode={edit.saveErrorCode}
        detail={editProductsStrings.saveErrorDetail}
        onRetryPress={edit.save}
        onCancelPress={edit.dismissSaveError}
      />

      <PDialog
        isVisible={blockedExit !== null}
        variant="destructive"
        title={editProductsStrings.discardTitle}
        message={editProductsStrings.discardMessage}
        safeLabel={editProductsStrings.keepEditing}
        onSafePress={keepEditing}
        actionLabel={editProductsStrings.discard}
        onActionPress={discard}
      />
    </View>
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
  toast: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg,
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  separator: {
    height: spacing.sm,
  },
  saveBar: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  pendingChanges: {
    ...textPresets.caption,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
