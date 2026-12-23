import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PIconButton, PMenu, spacing, textPresets } from 'ui-components';

import { editProductsStrings, homeStrings } from '../strings';

type ProductsHeaderProps = {
  // The menu belongs to the host: without this event there is no menu button.
  onMenuPress?: () => void;
  onEditProductsPress: () => void;
  // Nothing to edit while the list loads, has failed or is empty.
  isEditDisabled: boolean;
};

export function ProductsHeader({
  onMenuPress,
  onEditProductsPress,
  isEditDisabled,
}: ProductsHeaderProps) {
  return (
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
      <View style={styles.spacer} />
      <PMenu
        items={[
          {
            label: editProductsStrings.editMenuItem,
            icon: 'edit',
            onPress: onEditProductsPress,
            isDisabled: isEditDisabled,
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
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  spacer: {
    flex: 1,
  },
  // The menu trigger is quiet: the action it opens is not frequent.
  moreButton: {
    backgroundColor: 'transparent',
  },
  title: {
    ...textPresets.screenTitle,
  },
});
