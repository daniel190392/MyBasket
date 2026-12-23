import React from 'react';
import { StyleSheet, View } from 'react-native';
import { PIcon, PInput, colors, iconSize, spacing } from 'ui-components';

import { homeStrings } from '../strings';

type ProductSearchFieldProps = {
  value: string;
  onChangeText: (text: string) => void;
};

export function ProductSearchField({
  value,
  onChangeText,
}: ProductSearchFieldProps) {
  return (
    <View style={styles.search}>
      <PInput
        placeholder={homeStrings.searchPlaceholder}
        accessibilityLabel={homeStrings.searchAccessibilityLabel}
        value={value}
        onChangeText={onChangeText}
        leftIcon={
          <PIcon name="search" size={iconSize.md} color={colors.textMuted} />
        }
        containerStyle={styles.searchInput}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  search: {
    paddingHorizontal: spacing.lg,
  },
  searchInput: {
    marginBottom: spacing.sm,
  },
});
