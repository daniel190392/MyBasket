import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PIconButton, PMenu, colors, spacing, typography } from 'ui-components';

import {
  editProductsStrings,
  expiredStrings,
  homeStrings,
  removeLoadedStrings,
} from '../strings';

type ExpiredHeaderProps = {
  onMenuPress?: () => void;
  onRemoveProductsPress: () => void;
  isRemoveProductsDisabled: boolean;
};

// The title, the side menu button and the "more" menu with the one action the
// tab has.
export function ExpiredHeader({
  onMenuPress,
  onRemoveProductsPress,
  isRemoveProductsDisabled,
}: ExpiredHeaderProps) {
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
        {expiredStrings.title}
      </Text>
      <View style={styles.spacer} />
      <PMenu
        items={[
          {
            label: removeLoadedStrings.menuItem,
            icon: 'trash',
            onPress: onRemoveProductsPress,
            isDisabled: isRemoveProductsDisabled,
          },
        ]}
        renderTrigger={(open) => (
          <PIconButton
            icon="more"
            accessibilityLabel={editProductsStrings.moreOptionsLabel}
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
  title: {
    fontSize: typography.sizes['3xl'],
    fontWeight: typography.weights.bold,
    color: colors.primaryText,
  },
  spacer: {
    flex: 1,
  },
});
